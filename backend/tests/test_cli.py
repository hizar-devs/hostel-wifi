from app.models import Complaint, Payment, Student


def test_seed_demo_fills_empty_database_and_refuses_twice(app, db):
    runner = app.test_cli_runner()
    assert runner.invoke(args=["seed-demo"]).exit_code != 0  # needs --yes
    result = runner.invoke(args=["seed-demo", "--yes"])
    assert result.exit_code == 0, result.output
    assert db.session.query(Student).count() == 6
    assert db.session.query(Payment).count() == 6
    assert db.session.query(Complaint).count() == 3
    again = runner.invoke(args=["seed-demo", "--yes"])
    assert again.exit_code != 0 and "already has students" in again.output
