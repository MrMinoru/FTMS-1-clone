from django.core.management.base import BaseCommand

from fleet.models import Driver

PRESERVED_DRIVERS = (
    {
        "driver_code": "123-GFD",
        "first_name": "ALJOHN",
        "middle_name": "ANDAMON",
        "last_name": "MARIANO",
    },
    {
        "driver_code": "DEV-MOBILE-TEST-111",
        "first_name": "ALJOHN",
        "middle_name": "A.",
        "last_name": "MARIANO",
    },
)


class Command(BaseCommand):
    help = (
        "Create the preserved driver rows that seed_professional_drivers and "
        "seed_demo_driver_safety require (idempotent)."
    )

    def handle(self, *args, **options):
        for values in PRESERVED_DRIVERS:
            defaults = {key: value for key, value in values.items() if key != "driver_code"}
            driver, created = Driver.objects.get_or_create(
                driver_code=values["driver_code"], defaults=defaults
            )
            if created:
                self.stdout.write(
                    self.style.SUCCESS(f"Created preserved driver {driver.driver_code}.")
                )
            else:
                self.stdout.write(f"Preserved driver {driver.driver_code} already exists.")
