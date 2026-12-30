from collections import Counter
from collections.abc import Iterator, Sequence
from datetime import datetime, timedelta
from pathlib import Path

import pytest
from sqlalchemy import Connection, Engine, Row, delete, func, select, update

from backend import seed
from backend.crm.tables import activities, contacts, deals, organizations, stage_changes
from backend.db import metadata, open_engine
from backend.seed import fill, prepare, reset
from backend.tests.conftest import NEW_YORK, NOW

DAYS = [(2026, 12, 26), (2027, 1, 1), (2027, 3, 1), (2028, 2, 29), (2027, 12, 31)]


@pytest.fixture(params=DAYS, ids=str)
def now(request) -> datetime:
    return datetime(*request.param, 0, 20, tzinfo=NEW_YORK)


@pytest.fixture
def filled(db: Connection, now: datetime) -> Iterator[Connection]:
    fill(db, now)
    yield db


def months_back(now: datetime) -> list[str]:
    months = [now.year * 12 + now.month - 1 - back for back in range(12)]
    return [f"{month // 12}-{month % 12 + 1:02}" for month in months]


def test_there_is_the_right_amount_of_everything(filled: Connection):
    rows = filled.execute(select(organizations)).all()
    assert len(rows) == 25
    assert len({row.industry for row in rows}) >= 6
    assert len(filled.execute(select(contacts)).all()) == 50
    assert len(filled.execute(select(deals)).all()) == 70
    assert len(filled.execute(select(activities)).all()) == 120


def test_there_is_something_at_every_stage_and_status(filled: Connection):
    assert set(filled.scalars(select(deals.c.stage))) == {"new", "qualified", "proposal", "negotiation", "won", "lost"}
    assert set(filled.scalars(select(contacts.c.status))) == {"lead", "qualified", "customer"}


def test_deals_are_won_in_each_of_the_last_12_months(filled: Connection, now: datetime):
    won = filled.scalars(select(deals.c.closed_on).where(deals.c.stage == "won"))
    assert set(months_back(now)) <= {day.isoformat()[:7] for day in won}


def test_some_are_won_and_some_lost_in_the_last_30_days_and_one_today(filled: Connection, now: datetime):
    today = now.date()
    recent = filled.execute(
        select(deals.c.stage, deals.c.closed_on).where(deals.c.closed_on > today - timedelta(days=30))
    )
    counts = Counter(row.stage for row in recent)
    assert counts["won"] >= 3 and counts["lost"] >= 3
    assert today in filled.scalars(select(deals.c.closed_on).where(deals.c.stage == "won")).all()


def test_some_deals_are_late_and_some_close_in_the_months_ahead(filled: Connection, now: datetime):
    expected = filled.scalars(select(deals.c.expected_close_on).where(deals.c.closed_on.is_(None))).all()
    assert sum(day < now.date() for day in expected) >= 3
    assert sum(day > now.date() + timedelta(days=60) for day in expected) >= 3


def test_follow_ups_are_overdue_due_today_and_due_soon(filled: Connection, now: datetime):
    due = filled.scalars(
        select(activities.c.follow_up_on).where(activities.c.follow_up_on.is_not(None), ~activities.c.done)
    )
    days = [(day - now.date()).days for day in due]
    assert min(days) < 0 and 0 in days and any(0 < day <= 14 for day in days)


def test_lost_deals_show_how_far_they_got(filled: Connection):
    lost = set(filled.scalars(select(deals.c.id).where(deals.c.stage == "lost")))
    changes = filled.execute(select(stage_changes).where(stage_changes.c.to_stage == "lost")).all()
    assert {change.deal_id for change in changes} == lost
    assert {change.from_stage for change in changes} == {"new", "qualified", "proposal", "negotiation"}


def test_nothing_has_happened_in_the_future(filled: Connection, now: datetime):
    moments = [
        *filled.scalars(select(activities.c.happened_at)),
        *filled.scalars(select(stage_changes.c.changed_at)),
        *(
            moment
            for table in (organizations, contacts, deals)
            for moment in filled.scalars(select(table.c.created_at))
        ),
    ]
    assert max(moments) <= now
    assert max(filled.scalars(select(deals.c.closed_on).where(deals.c.closed_on.is_not(None)))) <= now.date()


def test_the_data_follows_the_apps_own_rules(filled: Connection):
    rows = filled.execute(select(deals)).all()
    for deal in rows:
        assert (deal.closed_on is not None) == (deal.stage in ("won", "lost"))
        steps = filled.execute(
            select(stage_changes).where(stage_changes.c.deal_id == deal.id).order_by(stage_changes.c.changed_at)
        ).all()
        assert [step.from_stage for step in steps] == ["new", *(step.to_stage for step in steps)][: len(steps)]
        assert deal.stage == (steps[-1].to_stage if steps else "new")
        assert all(step.changed_at >= deal.created_at for step in steps)
    winners = filled.scalars(
        select(contacts.c.status).join(deals, deals.c.contact_id == contacts.c.id).where(deals.c.stage == "won")
    )
    assert set(winners) == {"customer"}
    for stage in {deal.stage for deal in rows}:
        assert sorted(deal.position for deal in rows if deal.stage == stage) == list(
            range(sum(d.stage == stage for d in rows))
        )


def everything(engine: Engine) -> dict[str, Sequence[Row]]:
    with engine.connect() as connection:
        return {table.name: connection.execute(select(table)).all() for table in metadata.sorted_tables}


def test_reset_replaces_changed_data(engine: Engine):
    reset(engine, NOW)
    original = everything(engine)
    with engine.begin() as connection:
        connection.execute(delete(contacts))
        connection.execute(update(deals).values(name="Changed"))
    assert everything(engine) != original
    reset(engine, NOW)
    assert everything(engine) == original


def contact_count(engine: Engine) -> int:
    with engine.connect() as connection:
        return connection.execute(select(func.count()).select_from(contacts)).scalar_one()


def delete_the_contacts(engine: Engine) -> None:
    with engine.begin() as connection:
        connection.execute(delete(contacts))


def test_preparing_says_whether_it_filled_the_database(path: Path):
    engine = open_engine(path)
    assert prepare(engine, NOW) is True
    assert prepare(engine, NOW) is False


def test_the_command_puts_the_local_copy_back_to_the_sample_data(path: Path):
    engine = open_engine(path)
    prepare(engine, NOW)
    delete_the_contacts(engine)
    assert seed.command({}, NOW) == "The data is back to the sample data."
    assert contact_count(engine) == 50


def test_given_the_shared_database_the_command_fills_a_new_one_and_deletes_nothing(
    path: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
):
    """A SQLite file stands in for Postgres."""
    monkeypatch.setattr(seed, "open_postgres", lambda url: open_engine(Path(url)))
    shared = open_engine(tmp_path / "shared.db")
    settings = {"DATABASE_URL": str(tmp_path / "shared.db")}

    assert "sample data" in seed.command(settings, NOW)
    assert contact_count(shared) == 50

    delete_the_contacts(shared)
    assert "nothing was changed" in seed.command(settings, NOW)
    assert contact_count(shared) == 0
    assert not path.exists()
