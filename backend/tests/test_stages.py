from datetime import datetime, timedelta

import pytest
from fastapi import HTTPException
from sqlalchemy import Connection, insert, select, update

from backend.crm.stages import PROBABILITY, enter_stage, furthest_stage, place, place_on_top
from backend.crm.tables import contacts, deals, stage_changes
from backend.tests.conftest import NEW_YORK, NOW, TODAY


def add_deal(db: Connection, stage: str = "new", position: int = 0, **fields) -> int:
    values = {"name": "Audit", "value": 1000, "probability": 33, "created_at": NOW} | fields
    return db.execute(insert(deals).values(stage=stage, position=position, **values)).inserted_primary_key[0]


def add_contact(db: Connection, status: str = "lead") -> int:
    return db.execute(insert(contacts).values(name="Dale", status=status, created_at=NOW)).inserted_primary_key[0]


def deal(db: Connection, id: int):
    return db.execute(select(deals).where(deals.c.id == id)).one()


def status(db: Connection, id: int) -> str:
    return db.scalar(select(contacts.c.status).where(contacts.c.id == id))


def column(db: Connection, stage: str) -> list[tuple[int, int]]:
    rows = db.execute(select(deals.c.id, deals.c.position).where(deals.c.stage == stage).order_by(deals.c.position))
    return [tuple(row) for row in rows]


@pytest.mark.parametrize(
    ("stage", "probability"),
    [("new", 10), ("qualified", 25), ("proposal", 50), ("negotiation", 75), ("won", 100), ("lost", 0)],
)
def test_each_stage_sets_its_probability(db: Connection, stage: str, probability: int):
    id = add_deal(db)
    enter_stage(db, id, stage, NOW, from_stage="new")
    assert (deal(db, id).stage, deal(db, id).probability) == (stage, probability)
    assert PROBABILITY[stage] == probability


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_sets_todays_date_and_reopening_clears_it(db: Connection, stage: str):
    expected = TODAY + timedelta(days=20)
    id = add_deal(db, "proposal", expected_close_on=expected)
    enter_stage(db, id, stage, NOW, from_stage="proposal")
    assert (deal(db, id).closed_on, deal(db, id).expected_close_on) == (TODAY, expected)
    enter_stage(db, id, "negotiation", NOW, from_stage=stage)
    assert (deal(db, id).closed_on, deal(db, id).expected_close_on) == (None, expected)


def test_today_is_the_local_date_late_in_the_evening(db: Connection):
    id = add_deal(db)
    enter_stage(db, id, "won", datetime(2026, 12, 26, 23, 0, tzinfo=NEW_YORK), from_stage="new")
    assert deal(db, id).closed_on == TODAY


def test_winning_makes_the_main_contact_a_customer_and_reopening_does_not_undo_it(db: Connection):
    dale, other = add_contact(db), add_contact(db)
    id = add_deal(db, contact_id=dale)
    enter_stage(db, id, "won", NOW, from_stage="new")
    assert (status(db, dale), status(db, other)) == ("customer", "lead")
    enter_stage(db, id, "proposal", NOW, from_stage="won")
    assert status(db, dale) == "customer"


def test_losing_leaves_the_contact_alone(db: Connection):
    dale = add_contact(db, "qualified")
    enter_stage(db, add_deal(db, contact_id=dale), "lost", NOW, from_stage="new")
    assert status(db, dale) == "qualified"


def test_a_deal_with_no_contact_can_be_won(db: Connection):
    id = add_deal(db)
    enter_stage(db, id, "won", NOW, from_stage="new")
    assert deal(db, id).stage == "won"


def test_moving_adds_one_entry_and_adding_adds_none(db: Connection):
    id = add_deal(db)
    enter_stage(db, id, "won", NOW, from_stage=None)
    assert db.execute(select(stage_changes)).all() == []
    enter_stage(db, id, "proposal", NOW, from_stage="won")
    entry = db.execute(select(stage_changes)).one()
    assert (entry.deal_id, entry.from_stage, entry.to_stage, entry.changed_at) == (id, "won", "proposal", NOW)


def move(db: Connection, id: int, stage: str, before_id: int | None):
    db.execute(update(deals).where(deals.c.id == id).values(stage=stage))
    place(db, id, stage, before_id)


def test_a_deal_is_placed_at_the_top_middle_and_end_of_a_column(db: Connection):
    a, b = add_deal(db, "proposal", 0), add_deal(db, "proposal", 1)
    top, middle, end = add_deal(db), add_deal(db), add_deal(db)
    move(db, top, "proposal", a)
    move(db, middle, "proposal", b)
    move(db, end, "proposal", None)
    assert column(db, "proposal") == [(top, 0), (a, 1), (middle, 2), (b, 3), (end, 4)]


def test_a_deal_is_placed_higher_and_lower_in_its_own_column(db: Connection):
    a, b, c = (add_deal(db, "new", position) for position in range(3))
    place(db, a, "new", c)
    assert column(db, "new") == [(b, 0), (a, 1), (c, 2)]
    place(db, c, "new", b)
    assert column(db, "new") == [(c, 0), (b, 1), (a, 2)]
    place(db, c, "new", None)
    assert column(db, "new") == [(b, 0), (a, 1), (c, 2)]


def test_a_deal_is_placed_in_an_empty_column(db: Connection):
    id = add_deal(db, position=7)
    move(db, id, "lost", None)
    assert column(db, "lost") == [(id, 0)]


def test_a_deal_goes_on_top(db: Connection):
    a, b = add_deal(db, "new", 0), add_deal(db, "new", 1)
    place_on_top(db, b, "new")
    assert column(db, "new") == [(b, 0), (a, 1)]
    only = add_deal(db, "won", 5)
    place_on_top(db, only, "won")
    assert column(db, "won") == [(only, 0)]


def test_a_card_in_another_column_is_refused(db: Connection):
    id, elsewhere = add_deal(db, "new"), add_deal(db, "won")
    with pytest.raises(HTTPException) as refused:
        place(db, id, "new", elsewhere)
    assert refused.value.status_code == 422


@pytest.mark.parametrize(
    ("current", "visited", "furthest"),
    [
        ("lost", ["new", "qualified", "proposal", "lost"], "proposal"),
        ("lost", [], "new"),
        ("won", ["new", "negotiation", "won"], "negotiation"),
        ("won", [], "new"),
        ("qualified", ["new", "proposal", "won", "qualified"], "proposal"),
        ("proposal", [], "proposal"),
        ("qualified", ["negotiation", "qualified"], "negotiation"),
    ],
)
def test_the_furthest_open_stage(current: str, visited: list[str], furthest: str):
    assert furthest_stage(current, visited) == furthest
