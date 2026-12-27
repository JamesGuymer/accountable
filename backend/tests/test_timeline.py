import pytest
from fastapi.testclient import TestClient

from backend.tests.conftest import add, edit, get


def describe(entry: dict) -> str:
    return entry["description"] or f"{entry['from_stage']} to {entry['to_stage']}"


def test_newest_first_with_activities_and_stage_changes_mixed(client: TestClient):
    path = f"deals/{add(client, 'deals')['id']}"
    deal_id = get(client, path)["id"]
    edit(client, path, stage="proposal")
    add(client, "activities", deal_id=deal_id, description="Later", happened_at="2026-12-28T10:00:00Z")
    add(client, "activities", deal_id=deal_id, description="Earlier", happened_at="2026-12-20T10:00:00Z")
    entries = get(client, f"{path}/timeline")
    assert [describe(entry) for entry in entries] == ["Later", "new to proposal", "Earlier"]
    assert [entry["kind"] for entry in entries] == ["activity", "stage_change", "activity"]
    assert entries[1]["moment"] == "2026-12-26T19:30:00Z"


def test_a_contacts_timeline_includes_their_deals_and_no_one_elses(client: TestClient):
    dale, mina = add(client, "contacts")["id"], add(client, "contacts", name="Mina")["id"]
    his = add(client, "deals", name="Audit", contact_id=dale)["id"]
    hers = add(client, "deals", name="Solar", contact_id=mina)["id"]
    add(client, "activities", contact_id=dale, description="On Dale")
    add(client, "activities", deal_id=his, description="On the audit")
    add(client, "activities", deal_id=hers, description="On the solar")
    edit(client, f"deals/{his}", stage="won")
    edit(client, f"deals/{hers}", stage="lost")
    entries = get(client, f"contacts/{dale}/timeline")
    assert {describe(entry): entry["deal"] for entry in entries} == {
        "On Dale": None,
        "On the audit": {"id": his, "name": "Audit"},
        "new to won": {"id": his, "name": "Audit"},
    }
    assert {describe(entry): entry["contact"] for entry in entries}["On Dale"] == {"id": dale, "name": "Dale Okafor"}


def test_a_deals_timeline_leaves_out_its_contacts_own_activities(client: TestClient):
    dale = add(client, "contacts")["id"]
    deal = add(client, "deals", contact_id=dale)["id"]
    add(client, "activities", contact_id=dale)
    assert get(client, f"deals/{deal}/timeline") == []


@pytest.mark.parametrize("both", [True, False])
def test_an_activity_on_both_or_neither_is_refused(client: TestClient, both: bool):
    links = {"contact_id": add(client, "contacts")["id"], "deal_id": add(client, "deals")["id"]} if both else {}
    assert client.post("/api/activities", json={"type": "note", "description": "Called"} | links).status_code == 422


def test_clearing_a_follow_up_date_clears_done(client: TestClient):
    contact = add(client, "contacts")["id"]
    path = f"activities/{add(client, 'activities', contact_id=contact, follow_up_on='2026-12-30')['id']}"
    assert edit(client, path, done=True)["done"] is True
    cleared = edit(client, path, follow_up_on=None)
    assert (cleared["follow_up_on"], cleared["done"]) == (None, False)


def test_done_can_be_undone(client: TestClient):
    contact = add(client, "contacts")["id"]
    activity = add(client, "activities", contact_id=contact, follow_up_on="2026-12-30", done=True)
    assert activity["done"] is True
    assert edit(client, f"activities/{activity['id']}", done=False)["done"] is False
