from collections.abc import Callable

import pytest
from fastapi.testclient import TestClient

from backend.crm.stages import PROBABILITY, STAGES, Stage
from backend.tests.conftest import add, edit, get

TODAY, YESTERDAY, TOMORROW = "2026-12-26", "2026-12-25", "2026-12-27"


def move(client: TestClient, id: int, stage: str, before_id: int | None = None) -> dict:
    response = client.post(f"/api/deals/{id}/move", json={"stage": stage, "before_id": before_id})
    assert response.status_code == 200, response.text
    return response.json()


def column(client: TestClient, stage: str) -> list[int]:
    rows = [deal for deal in get(client, "deals") if deal["stage"] == stage]
    return [deal["id"] for deal in sorted(rows, key=lambda deal: deal["position"])]


def add_at(client: TestClient, stage: str, contact: int) -> int:
    return add(client, "deals", stage=stage, contact_id=contact)["id"]


def edit_to(client: TestClient, stage: str, contact: int) -> int:
    id = add(client, "deals", stage="lost" if stage == "new" else "new")["id"]
    return edit(client, f"deals/{id}", stage=stage, contact_id=contact)["id"]


def move_to(client: TestClient, stage: str, contact: int) -> int:
    id = add(client, "deals", stage="lost" if stage == "new" else "new", contact_id=contact)["id"]
    return move(client, id, stage)["id"]


@pytest.mark.parametrize("way", [add_at, edit_to, move_to])
@pytest.mark.parametrize("stage", STAGES)
def test_adding_editing_and_moving_follow_the_same_rules(client: TestClient, way: Callable, stage: Stage):
    contact = add(client, "contacts")["id"]
    deal = get(client, f"deals/{way(client, stage, contact)}")
    closed = stage in ("won", "lost")
    assert (deal["stage"], deal["probability"], deal["closed_on"]) == (
        stage,
        PROBABILITY[stage],
        TODAY if closed else None,
    )
    assert get(client, f"contacts/{contact}")["status"] == ("customer" if stage == "won" else "lead")


def test_a_deal_without_a_stage_is_new(client: TestClient):
    deal = add(client, "deals")
    assert (deal["stage"], deal["probability"], deal["closed_on"]) == ("new", 10, None)


def test_a_given_probability_or_closing_date_wins(client: TestClient):
    added = add(client, "deals", stage="proposal", probability=60)
    assert added["probability"] == 60
    assert add(client, "deals", stage="won", closed_on=YESTERDAY)["closed_on"] == YESTERDAY
    edited = edit(client, f"deals/{added['id']}", stage="negotiation", probability=85)
    assert edited["probability"] == 85
    assert edit(client, f"deals/{added['id']}", stage="lost", closed_on=YESTERDAY)["closed_on"] == YESTERDAY


def test_a_probability_set_by_hand_lasts_until_the_stage_changes(client: TestClient):
    path = f"deals/{add(client, 'deals', stage='proposal', probability=60)['id']}"
    assert edit(client, path, name="Renamed", stage="proposal")["probability"] == 60
    assert edit(client, path, stage="negotiation")["probability"] == 75


@pytest.mark.parametrize("value", [0, 1_000_000_000])
def test_values_at_the_limits_are_accepted(client: TestClient, value: int):
    assert add(client, "deals", value=value)["value"] == value


@pytest.mark.parametrize("value", [-1, 10.5, 1_000_000_001, "lots", None])
def test_other_values_are_refused(client: TestClient, value):
    id = add(client, "deals")["id"]
    assert client.post("/api/deals", json={"name": "Audit", "value": value}).status_code == 422
    assert client.patch(f"/api/deals/{id}", json={"value": value}).status_code == 422


def test_a_new_deal_needs_a_value(client: TestClient):
    assert client.post("/api/deals", json={"name": "Audit"}).status_code == 422


@pytest.mark.parametrize("probability", [0, 100])
def test_probabilities_at_the_limits_are_accepted(client: TestClient, probability: int):
    assert add(client, "deals", probability=probability)["probability"] == probability


@pytest.mark.parametrize("probability", [-1, 50.5, 101, None])
def test_other_probabilities_are_refused(client: TestClient, probability):
    id = add(client, "deals")["id"]
    assert client.patch(f"/api/deals/{id}", json={"probability": probability}).status_code == 422


@pytest.mark.parametrize(
    ("stage", "fields"),
    [
        ("won", {"probability": 90}),
        ("lost", {"probability": 5}),
        ("won", {"closed_on": TOMORROW}),
        ("won", {"closed_on": None}),
        ("proposal", {"closed_on": TODAY}),
    ],
)
def test_what_a_stage_does_not_allow_is_refused(client: TestClient, stage: str, fields: dict):
    new = {"name": "Audit", "value": 1, "stage": stage}
    assert client.post("/api/deals", json=new | fields).status_code == 422
    assert get(client, "deals") == []
    id = add(client, "deals", stage=stage)["id"]
    assert client.patch(f"/api/deals/{id}", json=fields).status_code == 422
    other = add(client, "deals", name="Unmoved")
    assert client.patch(f"/api/deals/{other['id']}", json={"stage": stage, "name": "Moved"} | fields).status_code == 422
    assert get(client, f"deals/{other['id']}")["name"] == "Unmoved"


def test_a_closing_date_can_be_edited(client: TestClient):
    path = f"deals/{add(client, 'deals', stage='won')['id']}"
    assert edit(client, path, closed_on="2026-11-30")["closed_on"] == "2026-11-30"


def test_reopening_restores_the_expected_close_date(client: TestClient):
    id = add(client, "deals", expected_close_on=TOMORROW)["id"]
    assert move(client, id, "won")["expected_close_on"] == TOMORROW
    reopened = move(client, id, "proposal")
    assert (reopened["expected_close_on"], reopened["closed_on"]) == (TOMORROW, None)


def test_a_contact_chosen_while_winning_a_deal_becomes_the_customer(client: TestClient):
    before, after = add(client, "contacts")["id"], add(client, "contacts")["id"]
    id = add(client, "deals", contact_id=before)["id"]
    edit(client, f"deals/{id}", stage="won", contact_id=after)
    assert get(client, f"contacts/{before}")["status"] == "lead"
    assert get(client, f"contacts/{after}")["status"] == "customer"


def test_new_deals_and_stage_edits_go_to_the_top(client: TestClient):
    first, second = add(client, "deals")["id"], add(client, "deals")["id"]
    other = add(client, "deals", stage="proposal")["id"]
    assert column(client, "new") == [second, first]
    edit(client, f"deals/{other}", stage="new")
    assert column(client, "new") == [other, second, first]
    edit(client, f"deals/{first}", name="Renamed", stage="new")
    assert column(client, "new") == [other, second, first]


def test_a_deal_moves_above_the_card_it_names_or_to_the_end(client: TestClient):
    c, b, a = (add(client, "deals")["id"] for _ in range(3))
    moving = add(client, "deals", stage="won")["id"]
    move(client, moving, "new", before_id=b)
    assert column(client, "new") == [a, moving, b, c]
    move(client, a, "new")
    assert column(client, "new") == [moving, b, c, a]


def test_a_move_above_a_card_in_another_column_changes_nothing(client: TestClient):
    contact = add(client, "contacts")["id"]
    id, elsewhere = add(client, "deals", contact_id=contact)["id"], add(client, "deals", stage="lost")["id"]
    before = get(client, "deals")
    response = client.post(f"/api/deals/{id}/move", json={"stage": "won", "before_id": elsewhere})
    assert response.status_code == 422
    assert get(client, "deals") == before
    assert get(client, f"contacts/{contact}")["status"] == "lead"
    assert get(client, f"deals/{id}/timeline") == []
