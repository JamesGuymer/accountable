import pytest
from fastapi.testclient import TestClient

from backend.tests.conftest import add, edit, get, remove

KINDS = ["organizations", "contacts", "deals"]


@pytest.mark.parametrize(
    ("kind", "fields"),
    [
        ("organizations", {"name": "Northwind", "website": "northwind.example", "industry": "Retail", "notes": "Big"}),
        (
            "contacts",
            {"name": "Dale", "email": "d@x.example", "phone": "555", "job_title": "Buyer", "status": "customer"},
        ),
        (
            "deals",
            {"name": "Audit", "stage": "proposal", "value": 500, "probability": 40, "expected_close_on": "2027-01-04"},
        ),
    ],
)
def test_add_read_edit_and_delete(client: TestClient, kind: str, fields: dict):
    id = add(client, kind, **fields)["id"]
    assert get(client, f"{kind}/{id}").items() >= fields.items()
    assert [row["name"] for row in get(client, kind)] == [fields["name"]]
    edit(client, f"{kind}/{id}", name="Renamed")
    assert get(client, f"{kind}/{id}").items() >= (fields | {"name": "Renamed"}).items()
    remove(client, f"{kind}/{id}")
    assert get(client, kind) == []


@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize("name", ["", "   ", None])
def test_a_name_is_needed(client: TestClient, kind: str, name: str | None):
    id = add(client, kind)["id"]
    assert client.post(f"/api/{kind}", json={"name": name, "value": 1}).status_code == 422
    assert client.patch(f"/api/{kind}/{id}", json={"name": name}).status_code == 422


def test_text_is_trimmed_and_blanks_are_saved_as_null(client: TestClient):
    row = add(client, "organizations", name="  Northwind  ", website="  ", industry="", notes=" Big ")
    assert (row["name"], row["website"], row["industry"], row["notes"]) == ("Northwind", None, None, "Big")


@pytest.mark.parametrize("kind", KINDS)
def test_two_records_with_the_same_name_are_both_kept(client: TestClient, kind: str):
    add(client, kind), add(client, kind)
    assert len(get(client, kind)) == 2


def test_two_contacts_with_the_same_email_are_both_kept(client: TestClient):
    first, second = (add(client, "contacts", email="dale@x.example") for _ in range(2))
    assert first["id"] != second["id"]


def test_a_contact_starts_as_a_lead(client: TestClient):
    assert add(client, "contacts")["status"] == "lead"
    assert client.post("/api/contacts", json={"name": "Dale", "status": "friend"}).status_code == 422


def test_an_activity_without_a_time_happened_now(client: TestClient):
    contact = add(client, "contacts")
    activity = add(client, "activities", contact_id=contact["id"])
    assert (activity["moment"], activity["done"], activity["follow_up_on"]) == ("2026-12-26T19:30:00Z", False, None)


def test_an_activity_can_be_edited_and_deleted_without_its_contact(client: TestClient):
    contact = add(client, "contacts")
    path = f"activities/{add(client, 'activities', contact_id=contact['id'])['id']}"
    changed = edit(client, path, type="call", happened_at="2026-12-20T09:00:00-05:00")
    assert (changed["type"], changed["description"], changed["moment"]) == ("call", "Called", "2026-12-20T14:00:00Z")
    remove(client, path)
    assert get(client, f"contacts/{contact['id']}/timeline") == []
    assert get(client, "contacts") == [contact]


@pytest.mark.parametrize("fields", [{"description": " "}, {"type": "meeting"}, {"type": None}, {"happened_at": None}])
def test_an_activity_needs_its_type_description_and_time(client: TestClient, fields: dict):
    contact = add(client, "contacts")
    id = add(client, "activities", contact_id=contact["id"])["id"]
    assert client.patch(f"/api/activities/{id}", json=fields).status_code == 422


def test_missing_records_are_404(client: TestClient):
    for path in ["organizations/9", "contacts/9", "deals/9", "contacts/9/timeline", "deals/9/timeline"]:
        assert client.get(f"/api/{path}").status_code == 404, path
    for path in ["organizations/9", "contacts/9", "deals/9", "activities/9"]:
        assert client.patch(f"/api/{path}", json={}).status_code == 404, path
        assert client.delete(f"/api/{path}").status_code == 404, path
    assert client.post("/api/deals/9/move", json={"stage": "won", "before_id": None}).status_code == 404


def test_a_link_to_a_missing_record_is_refused(client: TestClient):
    assert client.post("/api/contacts", json={"name": "Dale", "organization_id": 9}).status_code == 422
    assert client.post("/api/deals", json={"name": "Audit", "value": 1, "contact_id": 9}).status_code == 422
    assert client.post("/api/activities", json={"type": "note", "description": "x", "deal_id": 9}).status_code == 422
    id = add(client, "deals")["id"]
    assert client.patch(f"/api/deals/{id}", json={"organization_id": 9}).status_code == 422


@pytest.mark.parametrize("id", [2**31, -(2**31) - 1, 2**63])
def test_an_id_too_large_for_the_database_is_refused(client: TestClient, id: int):
    for path in ["organizations", "contacts", "deals"]:
        assert client.get(f"/api/{path}/{id}").status_code == 422, path
    for path in ["contacts", "deals"]:
        assert client.get(f"/api/{path}/{id}/timeline").status_code == 422, path
    for path in ["organizations", "contacts", "deals", "activities"]:
        assert client.patch(f"/api/{path}/{id}", json={}).status_code == 422, path
        assert client.delete(f"/api/{path}/{id}").status_code == 422, path
    assert client.post(f"/api/deals/{id}/move", json={"stage": "won", "before_id": None}).status_code == 422
    assert client.post("/api/contacts", json={"name": "Dale", "organization_id": id}).status_code == 422
    assert client.post("/api/deals", json={"name": "Audit", "value": 1, "organization_id": id}).status_code == 422
    assert client.post("/api/deals", json={"name": "Audit", "value": 1, "contact_id": id}).status_code == 422
    for owner in ["contact_id", "deal_id"]:
        assert client.post("/api/activities", json={"type": "note", "description": "x", owner: id}).status_code == 422


def test_the_largest_id_that_postgres_holds_is_only_missing(client: TestClient):
    assert client.get(f"/api/deals/{2**31 - 1}").status_code == 404


@pytest.mark.parametrize("moment", ["0001-01-01T00:00:00+14:00", "9999-12-31T23:59:00-12:00"])
def test_a_time_that_has_no_utc_date_is_refused(client: TestClient, moment: str):
    activity = {"type": "note", "description": "x", "deal_id": add(client, "deals")["id"], "happened_at": moment}
    assert client.post("/api/activities", json=activity).status_code == 422


@pytest.fixture
def linked(client: TestClient) -> dict[str, int]:
    """An organization with two contacts and two deals, one of them won, and an activity on the first of each."""
    organization = add(client, "organizations")["id"]
    contact = add(client, "contacts", organization_id=organization)["id"]
    add(client, "contacts", name="Mina", organization_id=organization)
    deal = add(client, "deals", organization_id=organization, contact_id=contact)["id"]
    add(client, "deals", stage="won", organization_id=organization)
    edit(client, f"deals/{deal}", stage="proposal")
    add(client, "activities", contact_id=contact)
    add(client, "activities", deal_id=deal)
    return {"organization": organization, "contact": contact, "deal": deal}


def test_rows_have_the_names_and_counts_the_screens_show(client: TestClient, linked: dict[str, int]):
    organization = get(client, f"organizations/{linked['organization']}")
    assert (organization["contact_count"], organization["deal_count"], organization["open_deal_count"]) == (2, 2, 1)
    assert [len(organization["contacts"]), len(organization["deals"])] == [2, 2]
    contact = get(client, f"contacts/{linked['contact']}")
    assert (contact["organization_name"], contact["deal_count"], contact["activity_count"]) == ("Northwind Foods", 1, 1)
    assert [deal["id"] for deal in contact["deals"]] == [linked["deal"]]
    deal = get(client, f"deals/{linked['deal']}")
    assert (deal["organization_name"], deal["contact_name"]) == ("Northwind Foods", "Dale Okafor")
    assert (deal["activity_count"], deal["stage_change_count"]) == (1, 1)


def test_deleting_an_organization_keeps_its_contacts_and_deals(client: TestClient, linked: dict[str, int]):
    remove(client, f"organizations/{linked['organization']}")
    contacts, deals = get(client, "contacts"), get(client, "deals")
    assert (len(contacts), len(deals)) == (2, 2)
    assert {row["organization_id"] for row in contacts + deals} == {None}
    assert get(client, f"deals/{linked['deal']}")["contact_id"] == linked["contact"]


def test_deleting_a_contact_keeps_its_deals_and_deletes_its_activities(client: TestClient, linked: dict[str, int]):
    remove(client, f"contacts/{linked['contact']}")
    deal = get(client, f"deals/{linked['deal']}")
    assert (deal["contact_id"], deal["contact_name"], deal["activity_count"]) == (None, None, 1)
    assert len(get(client, "deals")) == 2
    assert [entry["contact"] for entry in get(client, "dashboard")["recent"]] == [None, None]


def test_deleting_a_deal_deletes_its_activities_and_stage_changes(client: TestClient, linked: dict[str, int]):
    assert len(get(client, "dashboard")["recent"]) == 3
    remove(client, f"deals/{linked['deal']}")
    assert [entry["contact"]["id"] for entry in get(client, "dashboard")["recent"]] == [linked["contact"]]
    assert (len(get(client, "organizations")), len(get(client, "contacts"))) == (1, 2)
