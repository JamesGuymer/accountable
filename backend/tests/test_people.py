import sqlite3
from contextlib import closing
from dataclasses import replace
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select

from backend.app import create_app
from backend.people import users
from backend.seed import fill
from backend.tests.conftest import ALEX, CASEY, MORGAN, NOW, add, client_as, edit, get, remove
from backend.tests.test_migrations import BEFORE_SIGN_IN

KINDS = ["organizations", "contacts", "deals", "activities"]


@pytest.fixture
def morgan(app: FastAPI) -> TestClient:
    return client_as(app, MORGAN)


@pytest.fixture
def casey(app: FastAPI) -> TestClient:
    return client_as(app, CASEY)


def names(record: dict) -> tuple[str | None, str | None]:
    return record["added_by_name"], record["changed_by_name"]


def add_any(client: TestClient, kind: str) -> dict:
    """Adds a record of any of the four kinds. An activity is on a new contact."""
    on = {"contact_id": add(client, "contacts")["id"]} if kind == "activities" else {}
    return add(client, kind, **on)


def known_people(engine: Engine) -> list[tuple[str, str, str | None]]:
    with engine.connect() as connection:
        return [tuple(row) for row in connection.execute(select(users.c.id, users.c.email, users.c.name))]


@pytest.mark.parametrize("kind", KINDS)
def test_adding_sets_both_names_and_an_edit_sets_only_who_changed_it(client: TestClient, morgan: TestClient, kind: str):
    record = add_any(client, kind)
    assert names(record) == ("Alex Rivera", "Alex Rivera")
    text = "description" if kind == "activities" else "name"
    assert names(edit(morgan, f"{kind}/{record['id']}", **{text: "Changed"})) == ("Alex Rivera", "Morgan Ellis")


@pytest.mark.parametrize("kind", KINDS)
def test_an_edit_that_sends_no_fields_is_not_a_change(client: TestClient, morgan: TestClient, kind: str):
    record = add_any(client, kind)
    assert names(edit(morgan, f"{kind}/{record['id']}")) == ("Alex Rivera", "Alex Rivera")


def test_moving_a_card_changes_the_deal_and_not_the_other_cards(client: TestClient, morgan: TestClient):
    moved, left_behind = add(client, "deals")["id"], add(client, "deals", name="Solar")["id"]
    below = add(client, "deals", name="Heat pumps", stage="qualified")["id"]
    answer = morgan.post(f"/api/deals/{moved}/move", json={"stage": "qualified", "before_id": below})
    assert names(answer.json()) == ("Alex Rivera", "Morgan Ellis")
    assert get(client, f"deals/{below}")["position"] == 1
    for other in (left_behind, below):
        assert names(get(client, f"deals/{other}")) == ("Alex Rivera", "Alex Rivera")


def test_marking_a_follow_up_done_and_not_done_again_changes_its_activity(
    client: TestClient, morgan: TestClient, casey: TestClient
):
    contact = add(client, "contacts")["id"]
    path = f"activities/{add(client, 'activities', contact_id=contact, follow_up_on='2026-12-30')['id']}"
    assert names(edit(morgan, path, done=True)) == ("Alex Rivera", "Morgan Ellis")
    assert names(edit(casey, path, done=False)) == ("Alex Rivera", "casey@accountable.example")


def test_a_contact_who_becomes_a_customer_is_not_changed_by_whoever_won_the_deal(
    client: TestClient, morgan: TestClient
):
    contact = add(client, "contacts")["id"]
    edit(morgan, f"deals/{add(client, 'deals', contact_id=contact)['id']}", stage="won")
    customer = get(client, f"contacts/{contact}")
    assert (customer["status"], names(customer)) == ("customer", ("Alex Rivera", "Alex Rivera"))


def test_a_link_cleared_by_a_delete_is_not_a_change(client: TestClient, morgan: TestClient):
    organization = add(client, "organizations")["id"]
    contact = add(client, "contacts", organization_id=organization)["id"]
    remove(morgan, f"organizations/{organization}")
    unlinked = get(client, f"contacts/{contact}")
    assert (unlinked["organization_id"], names(unlinked)) == (None, ("Alex Rivera", "Alex Rivera"))


def test_sample_data_has_no_names_until_someone_edits_it(client: TestClient, engine: Engine):
    with engine.begin() as connection:
        fill(connection, NOW)
    for record in ("organizations/1", "contacts/1", "deals/1"):
        assert names(get(client, record)) == (None, None)
    activities = [entry for entry in get(client, "dashboard")["recent"] if entry["kind"] == "activity"]
    assert {names(activity) for activity in activities} == {(None, None)}
    assert names(edit(client, "organizations/1", notes="Rang to say hello")) == (None, "Alex Rivera")
    assert names(edit(client, f"activities/{activities[0]['id']}", description="Rang")) == (None, "Alex Rivera")


def test_records_from_before_sign_in_were_added_by_nobody(path: Path):
    with closing(sqlite3.connect(path)) as old:
        old.executescript(BEFORE_SIGN_IN)
    client = client_as(create_app(), ALEX)
    for record in ("organizations/1", "contacts/1", "deals/1"):
        assert names(get(client, record)) == (None, None)
    assert [names(entry) for entry in get(client, "deals/1/timeline")] == [(None, None), (None, None)]


def test_a_new_display_name_shows_on_what_the_person_added_before(app: FastAPI, morgan: TestClient):
    path = f"organizations/{add(morgan, 'organizations')['id']}"
    renamed = client_as(app, replace(MORGAN, name="Morgan Rivera"))
    assert names(get(renamed, path)) == ("Morgan Ellis", "Morgan Ellis")
    add(renamed, "contacts")
    assert names(get(renamed, path)) == ("Morgan Rivera", "Morgan Rivera")


def test_someone_who_loses_their_display_name_shows_as_their_email(app: FastAPI, morgan: TestClient):
    path = f"organizations/{add(morgan, 'organizations')['id']}"
    edit(client_as(app, replace(MORGAN, name=None)), path, notes="Changed")
    assert names(get(morgan, path)) == ("morgan@accountable.example", "morgan@accountable.example")


def test_who_added_or_changed_a_record_is_never_read_from_the_request(client: TestClient, morgan: TestClient):
    add(morgan, "contacts")
    claim = {"added_by": MORGAN.id, "changed_by": MORGAN.id, "added_by_name": "Morgan Ellis"}
    organization = add(client, "organizations", **claim)
    assert names(organization) == ("Alex Rivera", "Alex Rivera")
    assert names(edit(client, f"organizations/{organization['id']}", notes="Changed", **claim)) == (
        "Alex Rivera",
        "Alex Rivera",
    )


def test_rows_timelines_and_recent_activity_carry_the_names_and_a_stage_change_carries_none(
    client: TestClient, casey: TestClient
):
    organization = add(client, "organizations")["id"]
    contact = add(casey, "contacts", organization_id=organization)["id"]
    deal = add(client, "deals", organization_id=organization, contact_id=contact)["id"]
    add(casey, "activities", deal_id=deal)
    edit(client, f"deals/{deal}", stage="proposal")

    assert [names(row) for row in get(client, "contacts")] == [("casey@accountable.example",) * 2]
    detail = get(client, f"organizations/{organization}")
    assert names(detail["contacts"][0]) == ("casey@accountable.example",) * 2
    assert names(detail["deals"][0]) == ("Alex Rivera", "Alex Rivera")
    for entries in (
        get(client, f"deals/{deal}/timeline"),
        get(client, f"contacts/{contact}/timeline"),
        get(client, "dashboard")["recent"],
    ):
        assert {entry["kind"]: names(entry) for entry in entries} == {
            "activity": ("casey@accountable.example",) * 2,
            "stage_change": (None, None),
        }


def test_a_persons_row_is_brought_up_to_date_by_each_save_and_not_by_a_load(
    client: TestClient, morgan: TestClient, engine: Engine
):
    organization = add(client, "organizations")["id"]
    get(morgan, "organizations")
    assert known_people(engine) == [(ALEX.id, "alex@accountable.example", "Alex Rivera")]
    remove(morgan, f"organizations/{organization}")
    assert known_people(engine) == [
        (ALEX.id, "alex@accountable.example", "Alex Rivera"),
        (MORGAN.id, "morgan@accountable.example", "Morgan Ellis"),
    ]
