import os

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError

DEVELOPMENT_SEED_COMMANDS = (
    "seed_demo_vehicle",
    "seed_vehicle_registry",
    "seed_fleet_reference_fuel",
    "seed_preserved_drivers",
    "seed_professional_drivers",
    "seed_demo_driver_safety",
    "seed_transport_requests",
    "seed_transport_demo",
    "seed_dispatch_demo",
    "seed_consolidation_demo",
    "seed_fuel_demo",
)
SEED_ENV_FLAG = "FTMS_SEED_DEMO_DATA"


class Command(BaseCommand):
    help = (
        "Docker startup bootstrap: apply migrations, create the local admin with "
        "TOTP, then run the idempotent development seeds in dependency order."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--skip-migrate", action="store_true", help="Do not run database migrations."
        )
        parser.add_argument(
            "--skip-admin", action="store_true", help="Do not bootstrap the admin account."
        )
        parser.add_argument(
            "--skip-seeds", action="store_true", help="Do not run development seeds."
        )

    def handle(self, *args, **options):
        if not options["skip_migrate"]:
            self.stdout.write("Applying database migrations...")
            call_command("migrate", interactive=False, verbosity=1)
        if not options["skip_admin"]:
            call_command("bootstrap_admin")
        if options["skip_seeds"] or not self.seeds_enabled():
            self.stdout.write(self.style.WARNING("Development seeds skipped."))
            return
        skipped = []
        for name in DEVELOPMENT_SEED_COMMANDS:
            self.stdout.write(f"Running seed {name}...")
            try:
                call_command(name)
            except CommandError as error:
                skipped.append(name)
                self.stdout.write(self.style.WARNING(f"Seed {name} skipped: {error}"))
            except Exception as error:
                skipped.append(name)
                self.stdout.write(self.style.WARNING(f"Seed {name} failed: {error}"))
        ran = len(DEVELOPMENT_SEED_COMMANDS) - len(skipped)
        if skipped:
            self.stdout.write(
                self.style.WARNING(
                    f"Bootstrap finished: {ran} seeds applied, "
                    f"{len(skipped)} skipped ({', '.join(skipped)})."
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(f"Bootstrap finished: all {ran} seeds applied.")
            )

    @staticmethod
    def seeds_enabled():
        return os.getenv(SEED_ENV_FLAG, "true").strip().lower() in {"1", "true", "yes"}
