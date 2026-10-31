from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from fleet.management.commands.seed_preserved_drivers import PRESERVED_DRIVERS
from fleet.models import Driver


class SeedPreservedDriversTests(TestCase):
    def seed(self):
        call_command("seed_preserved_drivers", stdout=StringIO())

    def test_creates_both_preserved_drivers(self):
        self.seed()

        for values in PRESERVED_DRIVERS:
            driver = Driver.objects.get(driver_code=values["driver_code"])
            self.assertEqual(driver.first_name, values["first_name"])
            self.assertEqual(driver.middle_name, values["middle_name"])
            self.assertEqual(driver.last_name, values["last_name"])
            self.assertEqual(driver.employment_status, Driver.EmploymentStatus.ACTIVE)

    def test_rerun_does_not_duplicate_or_modify_existing_rows(self):
        self.seed()
        existing = Driver.objects.get(driver_code="123-GFD")
        existing.first_name = "Changed"
        existing.save(update_fields=["first_name", "updated_at"])

        output = StringIO()
        call_command("seed_preserved_drivers", stdout=output)

        self.assertEqual(Driver.objects.filter(driver_code="123-GFD").count(), 1)
        self.assertEqual(Driver.objects.count(), len(PRESERVED_DRIVERS))
        self.assertEqual(
            Driver.objects.get(driver_code="123-GFD").first_name, "Changed"
        )
        self.assertIn("already exists", output.getvalue())

    def test_professional_driver_seed_runs_after_this_seed(self):
        self.seed()
        output = StringIO()
        call_command("seed_professional_drivers", stdout=output)
        self.assertIn("Preserved ALJOHN row:", output.getvalue())
