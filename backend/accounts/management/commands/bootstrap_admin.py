import os
import secrets

import pyotp
from django.conf import settings
from django.contrib.auth import get_user_model, password_validation
from django.contrib.auth.hashers import check_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import StaffProfile, TwoFactorCredential
from accounts.two_factor import (
    TwoFactorConfigurationError,
    decrypt_secret,
    encrypt_secret,
    issue_recovery_codes,
    provisioning_data,
)

DEFAULT_USERNAME = "admin"
KEY_HELP = (
    'Generate one with: python -c "from cryptography.fernet import Fernet; '
    'print(Fernet.generate_key().decode())" and set TWO_FACTOR_ENCRYPTION_KEY in .env.'
)


class Command(BaseCommand):
    help = (
        "Create or reconcile the local Fleet Admin account with an enabled TOTP "
        "credential and print its one-time setup block (development only)."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--username",
            default=os.getenv("DJANGO_BOOTSTRAP_ADMIN_USERNAME", ""),
            help="Defaults to DJANGO_BOOTSTRAP_ADMIN_USERNAME or 'admin'.",
        )
        parser.add_argument(
            "--password",
            default=os.getenv("DJANGO_BOOTSTRAP_ADMIN_PASSWORD", ""),
            help="Defaults to DJANGO_BOOTSTRAP_ADMIN_PASSWORD; generated when absent.",
        )
        parser.add_argument(
            "--email",
            default=os.getenv("DJANGO_BOOTSTRAP_ADMIN_EMAIL", ""),
            help="Defaults to DJANGO_BOOTSTRAP_ADMIN_EMAIL.",
        )
        parser.add_argument(
            "--show-totp",
            action="store_true",
            help="Reprint the TOTP setup block for an already enabled credential.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.TWO_FACTOR_ENCRYPTION_KEY:
            raise CommandError(f"TWO_FACTOR_ENCRYPTION_KEY is not set. {KEY_HELP}")

        username_value = (options["username"] or "").strip() or DEFAULT_USERNAME
        password = (options["password"] or "").strip()
        email = (options["email"] or "").strip()
        user_model = get_user_model()
        username = user_model.normalize_username(username_value)

        user = user_model.objects.filter(username=username).first()
        created = user is None
        password_ready = False
        changed = []
        if created:
            user = user_model(
                username=username,
                email=email,
                is_active=True,
                is_staff=True,
                is_superuser=True,
            )
            if not password:
                password = secrets.token_urlsafe(18)
            self._validate_password(password, user)
            user.set_password(password)
            user.save()
            password_ready = True
        else:
            if not (user.is_superuser and user.is_staff and user.is_active):
                user.is_superuser = True
                user.is_staff = True
                user.is_active = True
                changed.extend(["is_superuser", "is_staff", "is_active"])
            if email and user.email != email:
                user.email = email
                changed.append("email")
            if password and not check_password(password, user.password):
                self._validate_password(password, user)
                user.set_password(password)
                changed.append("password")
                password_ready = True
            if changed:
                user.save(update_fields=changed)

        StaffProfile.objects.update_or_create(
            user=user, defaults={"role": StaffProfile.Role.FLEET_ADMIN}
        )

        credential = TwoFactorCredential.objects.filter(user=user).first()
        recovery_codes = None
        if credential is None or not credential.is_enabled:
            secret = pyotp.random_base32()
            try:
                encrypted_secret = encrypt_secret(secret)
            except TwoFactorConfigurationError as error:
                raise CommandError(
                    f"TWO_FACTOR_ENCRYPTION_KEY is not a valid Fernet key. {KEY_HELP}"
                ) from error
            if credential is None:
                credential = TwoFactorCredential(user=user, encrypted_secret=encrypted_secret)
            else:
                credential.encrypted_secret = encrypted_secret
            credential.is_enabled = True
            credential.enabled_at = timezone.now()
            credential.last_used_time_step = None
            credential.save()
            recovery_codes = issue_recovery_codes(credential)
        else:
            try:
                secret = decrypt_secret(credential.encrypted_secret)
            except TwoFactorConfigurationError as error:
                raise CommandError(
                    "The stored TOTP secret cannot be decrypted with the current "
                    "TWO_FACTOR_ENCRYPTION_KEY. Restore the original key or delete "
                    f"the TwoFactorCredential for user '{username}' and re-run."
                ) from error

        if recovery_codes is not None or options["show_totp"]:
            self._print_setup(user, secret, password if password_ready else "", recovery_codes)
        elif changed:
            self.stdout.write(
                f"Admin '{username}' already exists with TOTP enabled; "
                f"updated: {', '.join(changed)}."
            )
        else:
            self.stdout.write(
                f"Admin '{username}' already exists with TOTP enabled; no credentials changed."
            )

    @staticmethod
    def _validate_password(password, user):
        try:
            password_validation.validate_password(password, user)
        except ValidationError as error:
            raise CommandError(
                "Bootstrap admin password does not meet security requirements: "
                + "; ".join(error.messages)
            ) from error

    def _print_setup(self, user, secret, password, recovery_codes):
        setup = provisioning_data(user, secret)
        self.stdout.write("")
        self.stdout.write(self.style.SUCCESS("=" * 72))
        self.stdout.write(self.style.SUCCESS(" FTMS local admin provisioned (development only)"))
        self.stdout.write(f"   Username: {user.username}")
        if password:
            self.stdout.write(f"   Password: {password}")
        else:
            self.stdout.write("   Password: unchanged (see DJANGO_BOOTSTRAP_ADMIN_PASSWORD)")
        self.stdout.write(f"   TOTP account label: {setup['account_label']}")
        self.stdout.write(f"   TOTP provisioning URI: {setup['provisioning_uri']}")
        self.stdout.write(f"   TOTP manual setup key: {setup['manual_setup_key']}")
        if recovery_codes:
            self.stdout.write("   Recovery codes (shown once):")
            for code in recovery_codes:
                self.stdout.write(f"     - {code}")
        else:
            self.stdout.write(
                "   Recovery codes: issued at first provisioning and not shown again."
            )
        self.stdout.write(
            "   Sign in, then enter a 6-digit code from your authenticator app."
        )
        self.stdout.write(self.style.SUCCESS("=" * 72))
        self.stdout.write("")
