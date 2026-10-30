import os
from io import StringIO
from unittest.mock import patch

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from accounts.management.commands import bootstrap_stack


class BootstrapStackTests(TestCase):
    @patch("accounts.management.commands.bootstrap_stack.call_command")
    def test_runs_migrate_admin_then_every_seed_in_order(self, mocked):
        call_command("bootstrap_stack", stdout=StringIO())

        names = [entry.args[0] for entry in mocked.call_args_list]
        self.assertEqual(names[0], "migrate")
        self.assertEqual(names[1], "bootstrap_admin")
        self.assertEqual(
            names[2:], list(bootstrap_stack.DEVELOPMENT_SEED_COMMANDS)
        )

    @patch("accounts.management.commands.bootstrap_stack.call_command")
    def test_seed_failures_are_reported_without_aborting(self, mocked):
        def failing(name, *args, **kwargs):
            if name == "seed_demo_driver_safety":
                raise CommandError("cohort missing")
            if name == "seed_dispatch_demo":
                raise RuntimeError("unexpected boom")

        mocked.side_effect = failing
        output = StringIO()
        call_command("bootstrap_stack", stdout=output)
        text = output.getvalue()

        self.assertIn("seed_demo_driver_safety skipped: cohort missing", text)
        self.assertIn("seed_dispatch_demo failed: unexpected boom", text)
        self.assertIn("9 seeds applied, 2 skipped", text)

    @patch("accounts.management.commands.bootstrap_stack.call_command")
    def test_reports_success_when_all_seeds_apply(self, mocked):
        output = StringIO()
        call_command("bootstrap_stack", stdout=output)
        self.assertIn(
            f"all {len(bootstrap_stack.DEVELOPMENT_SEED_COMMANDS)} seeds applied",
            output.getvalue(),
        )

    @patch("accounts.management.commands.bootstrap_stack.call_command")
    def test_skip_flags_do_not_call_skipped_steps(self, mocked):
        call_command(
            "bootstrap_stack",
            "--skip-admin",
            "--skip-seeds",
            stdout=StringIO(),
        )
        mocked.assert_called_once_with("migrate", interactive=False, verbosity=1)

    @patch("accounts.management.commands.bootstrap_stack.call_command")
    def test_seed_env_flag_disables_seeding(self, mocked):
        with patch.dict(os.environ, {bootstrap_stack.SEED_ENV_FLAG: "false"}):
            output = StringIO()
            call_command("bootstrap_stack", stdout=output)

        names = [entry.args[0] for entry in mocked.call_args_list]
        self.assertEqual(names, ["migrate", "bootstrap_admin"])
        self.assertIn("Development seeds skipped.", output.getvalue())

    @patch("accounts.management.commands.bootstrap_stack.call_command")
    def test_migrate_flag_skips_migrations(self, mocked):
        call_command(
            "bootstrap_stack", "--skip-migrate", "--skip-admin", "--skip-seeds",
            stdout=StringIO(),
        )
        mocked.assert_not_called()
