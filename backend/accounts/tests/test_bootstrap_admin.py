import re
from io import StringIO

import pyotp
from cryptography.fernet import Fernet
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import StaffProfile, TwoFactorCredential, TwoFactorRecoveryCode
from accounts.two_factor import decrypt_secret

PASSWORD = "A-strong-test-password-42!"


@override_settings(TWO_FACTOR_ENCRYPTION_KEY=Fernet.generate_key().decode())
class BootstrapAdminTests(TestCase):
    def bootstrap(self, stdout=None, **kwargs):
        options = {"username": "localadmin", "password": PASSWORD}
        options.update(kwargs)
        call_command("bootstrap_admin", stdout=stdout or StringIO(), **options)

    def test_creates_fleet_admin_with_enabled_totp(self):
        self.bootstrap()

        user = get_user_model().objects.get(username="localadmin")
        self.assertTrue(user.is_superuser)
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_active)
        self.assertTrue(user.check_password(PASSWORD))
        self.assertEqual(user.staff_profile.role, StaffProfile.Role.FLEET_ADMIN)

        credential = TwoFactorCredential.objects.get(user=user)
        self.assertTrue(credential.is_enabled)
        self.assertIsNotNone(credential.enabled_at)
        self.assertEqual(
            TwoFactorRecoveryCode.objects.filter(credential=credential).count(), 8
        )

    def test_rerun_is_idempotent_and_preserves_credentials(self):
        self.bootstrap()
        first_secret = decrypt_secret(
            TwoFactorCredential.objects.get(user__username="localadmin").encrypted_secret
        )

        output = StringIO()
        self.bootstrap(stdout=output, password="")

        user = get_user_model().objects.get(username="localadmin")
        self.assertTrue(user.check_password(PASSWORD))
        self.assertEqual(get_user_model().objects.filter(username="localadmin").count(), 1)
        self.assertEqual(TwoFactorCredential.objects.filter(user=user).count(), 1)
        self.assertEqual(
            TwoFactorRecoveryCode.objects.filter(credential__user=user).count(), 8
        )
        self.assertEqual(
            decrypt_secret(
                TwoFactorCredential.objects.get(user=user).encrypted_secret
            ),
            first_secret,
        )
        self.assertIn("already exists with TOTP enabled", output.getvalue())
        self.assertIn("no credentials changed", output.getvalue())
        self.assertNotIn(PASSWORD, output.getvalue())

    def test_prints_provisioning_block_on_first_run_only(self):
        output = StringIO()
        self.bootstrap(stdout=output)
        text = output.getvalue()
        self.assertIn("FTMS local admin provisioned", text)
        self.assertIn("otpauth://totp/", text)
        self.assertIn(PASSWORD, text)
        self.assertIn("Recovery codes (shown once):", text)

        second = StringIO()
        self.bootstrap(stdout=second)
        self.assertNotIn("otpauth://totp/", second.getvalue())

    def test_show_totp_reprints_existing_setup(self):
        self.bootstrap()
        output = StringIO()
        self.bootstrap(stdout=output, show_totp=True, password="")
        self.assertIn("otpauth://totp/", output.getvalue())
        self.assertIn("not shown again", output.getvalue())

    def test_generated_password_is_printed_when_absent(self):
        output = StringIO()
        self.bootstrap(stdout=output, password="")
        match = re.search(r"   Password: (\S+)", output.getvalue())
        self.assertIsNotNone(match)
        user = get_user_model().objects.get(username="localadmin")
        self.assertTrue(user.check_password(match.group(1)))

    def test_existing_account_is_reconciled_to_superuser(self):
        get_user_model().objects.create_user(username="localadmin", password=PASSWORD)
        self.bootstrap()
        user = get_user_model().objects.get(username="localadmin")
        self.assertTrue(user.is_superuser)
        self.assertEqual(user.staff_profile.role, StaffProfile.Role.FLEET_ADMIN)

    def test_password_rotation_when_environment_password_changes(self):
        self.bootstrap()
        rotated = "Another-strong-password-77!"
        self.bootstrap(password=rotated)
        user = get_user_model().objects.get(username="localadmin")
        self.assertTrue(user.check_password(rotated))

    def test_reports_reconciled_fields_without_echoing_the_password(self):
        self.bootstrap()
        rotated = "Another-strong-password-77!"
        output = StringIO()
        self.bootstrap(stdout=output, password=rotated)
        text = output.getvalue()
        self.assertIn("already exists with TOTP enabled", text)
        self.assertIn("updated: password", text)
        self.assertNotIn(rotated, text)

    def test_rejects_password_that_fails_validation(self):
        with self.assertRaisesMessage(CommandError, "does not meet security requirements"):
            self.bootstrap(password="short")

    @override_settings(TWO_FACTOR_ENCRYPTION_KEY="")
    def test_requires_fernet_encryption_key(self):
        before = get_user_model().objects.count()
        with self.assertRaisesMessage(CommandError, "TWO_FACTOR_ENCRYPTION_KEY is not set"):
            call_command("bootstrap_admin", username="localadmin", stdout=StringIO())
        self.assertEqual(get_user_model().objects.count(), before)

    def test_bootstrapped_admin_completes_totp_login(self):
        self.bootstrap()
        credential = TwoFactorCredential.objects.get(user__username="localadmin")
        secret = decrypt_secret(credential.encrypted_secret)

        client = APIClient(enforce_csrf_checks=True)
        csrf = client.get("/api/v1/auth/csrf/").json()["csrf_token"]
        login = client.post(
            "/api/v1/auth/login/",
            {"username": "localadmin", "password": PASSWORD},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        self.assertEqual(login.status_code, 200)
        self.assertTrue(login.json()["two_factor_required"])

        verify = client.post(
            "/api/v1/auth/2fa/verify/",
            {
                "challenge_token": login.json()["challenge_token"],
                "method": "totp",
                "code": pyotp.TOTP(secret).now(),
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        self.assertEqual(verify.status_code, 200)
        self.assertEqual(verify.json()["user"]["role"], "FLEET_ADMIN")
        self.assertEqual(verify.json()["user"]["username"], "localadmin")
        self.assertIn("sessionid", verify.cookies)
