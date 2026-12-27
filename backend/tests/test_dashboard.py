from datetime import datetime

from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.db import current_time
from backend.tests.conftest import NEW_YORK, add, edit, get


def dashboard(client: TestClient) -> dict:
    return get(client, "dashboard")


def funnel(client: TestClient) -> dict[str, tuple[int, int | None]]:
    return {row["stage"]: (row["value"], row["moved_on"]) for row in dashboard(client)["funnel"]}


def test_an_empty_database_gives_zeros(client: TestClient):
    data = dashboard(client)
    assert data["headline"] == {"won_revenue": 0, "won_deals": 0, "open_value": 0, "expected_revenue": 0}
    assert [(month["revenue"], month["deals"]) for month in data["months"]] == [(0, 0)] * 12
    assert [(row["deals"], row["value"], row["expected_revenue"]) for row in data["pipeline"]] == [(0, 0, 0)] * 4
    assert [(row["value"], row["moved_on"]) for row in data["funnel"]] == [(0, None)] * 5
    assert (data["follow_ups"], data["recent"]) == ([], [])


def test_the_headline_and_pipeline_figures(client: TestClient):
    add(client, "deals", value=1000)
    add(client, "deals", value=2000, probability=30)
    add(client, "deals", stage="negotiation", value=4000)
    add(client, "deals", stage="won", value=8000)
    add(client, "deals", stage="won", value=500, closed_on="2026-12-01")
    add(client, "deals", stage="won", value=16000, closed_on="2026-11-30")
    add(client, "deals", stage="lost", value=32000)
    data = dashboard(client)
    assert data["headline"] == {"won_revenue": 8500, "won_deals": 2, "open_value": 7000, "expected_revenue": 3700}
    assert data["pipeline"] == [
        {"stage": "new", "deals": 2, "value": 3000, "expected_revenue": 700},
        {"stage": "qualified", "deals": 0, "value": 0, "expected_revenue": 0},
        {"stage": "proposal", "deals": 0, "value": 0, "expected_revenue": 0},
        {"stage": "negotiation", "deals": 1, "value": 4000, "expected_revenue": 3000},
    ]


def test_expected_revenue_ending_in_50_cents_rounds_up(client: TestClient):
    add(client, "deals", stage="qualified", value=10)
    data = dashboard(client)
    assert (data["headline"]["expected_revenue"], data["pipeline"][1]["expected_revenue"]) == (3, 3)
    add(client, "deals", stage="qualified", value=10)
    assert dashboard(client)["headline"]["expected_revenue"] == 5


def test_twelve_months_across_a_new_year_with_empty_ones(app: FastAPI, client: TestClient):
    app.dependency_overrides[current_time] = lambda: datetime(2027, 2, 10, tzinfo=NEW_YORK)
    for value, closed_on in [
        (1, "2026-02-28"),
        (10, "2026-03-01"),
        (100, "2026-12-31"),
        (1000, "2026-12-01"),
        (5, "2027-02-10"),
    ]:
        add(client, "deals", stage="won", value=value, closed_on=closed_on)
    months = dashboard(client)["months"]
    assert [month["month"] for month in months] == [
        *(f"2026-{number:02}" for number in range(3, 13)),
        "2027-01",
        "2027-02",
    ]
    assert {month["month"]: (month["revenue"], month["deals"]) for month in months if month["deals"]} == {
        "2026-03": (10, 1),
        "2026-12": (1100, 2),
        "2027-02": (5, 1),
    }


def test_a_closing_date_edited_to_last_month_moves_the_revenue_there(client: TestClient):
    id = add(client, "deals", stage="won", value=700)["id"]
    assert dashboard(client)["months"][-1] == {"month": "2026-12", "revenue": 700, "deals": 1}
    edit(client, f"deals/{id}", closed_on="2026-11-30")
    assert [(month["month"], month["revenue"]) for month in dashboard(client)["months"][-2:]] == [
        ("2026-11", 700),
        ("2026-12", 0),
    ]


def test_the_funnel_counts_a_deal_up_to_the_furthest_stage_it_reached(client: TestClient):
    add(client, "deals", stage="qualified", value=1)
    lost = add(client, "deals", stage="proposal", value=10)["id"]
    edit(client, f"deals/{lost}", stage="lost")
    add(client, "deals", stage="won", value=100, closed_on="2024-06-01")
    reopened = add(client, "deals", value=1000)["id"]
    for stage in ["negotiation", "won", "qualified"]:
        edit(client, f"deals/{reopened}", stage=stage)
    add(client, "deals", stage="lost", value=10000)
    assert funnel(client) == {
        "new": (11111, 10),
        "qualified": (1111, 100),
        "proposal": (1110, 99),
        "negotiation": (1100, 9),
        "won": (100, None),
    }


def test_a_stage_with_no_value_has_no_share(client: TestClient):
    add(client, "deals", value=50)
    assert funnel(client) == {
        "new": (50, 0),
        "qualified": (0, None),
        "proposal": (0, None),
        "negotiation": (0, None),
        "won": (0, None),
    }


def test_follow_ups_are_in_order_without_done_ones(client: TestClient):
    organization = add(client, "organizations")["id"]
    contact = add(client, "contacts", organization_id=organization)
    deal = add(client, "deals", organization_id=organization)
    for description, day, links in [
        ("Soon", "2026-12-30", {"contact_id": contact["id"]}),
        ("Overdue", "2026-12-20", {"deal_id": deal["id"]}),
        ("Today", "2026-12-26", {"contact_id": contact["id"]}),
        ("Much later", "2027-06-01", {"contact_id": contact["id"]}),
    ]:
        add(client, "activities", description=description, follow_up_on=day, **links)
    add(client, "activities", description="Done", follow_up_on="2026-12-21", done=True, contact_id=contact["id"])
    add(client, "activities", description="None", contact_id=contact["id"])
    follow_ups = dashboard(client)["follow_ups"]
    assert [row["description"] for row in follow_ups] == ["Overdue", "Today", "Soon", "Much later"]
    assert follow_ups[0]["deal"] == {"id": deal["id"], "name": "Energy audit"}
    assert (follow_ups[0]["contact"], follow_ups[1]["deal"]) == (None, None)
    assert follow_ups[1]["contact"] == {"id": contact["id"], "name": "Dale Okafor"}
    assert {row["organization_name"] for row in follow_ups} == {"Northwind Foods"}


def test_the_ten_latest_entries_without_future_ones(client: TestClient):
    deal = add(client, "deals")["id"]
    for day in range(1, 13):
        add(client, "activities", deal_id=deal, description=str(day), happened_at=f"2026-12-{day:02}T10:00:00Z")
    edit(client, f"deals/{deal}", stage="proposal")
    add(client, "activities", deal_id=deal, description="Tomorrow", happened_at="2026-12-27T19:31:00Z")
    recent = dashboard(client)["recent"]
    assert [entry["description"] for entry in recent] == [None, *(str(day) for day in range(12, 3, -1))]
    assert (recent[0]["kind"], recent[0]["deal"]["id"]) == ("stage_change", deal)
