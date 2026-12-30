import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.tests.conftest import MORGAN, add, client_as, edit, remove

NOTHING = {"results": [], "total": 0}


def search(client: TestClient, text: str) -> dict:
    response = client.get("/api/search", params={"q": text})
    assert response.status_code == 200, response.text
    return response.json()


def names(found: dict, kind: str = "organizations") -> list[str]:
    return [result["name"] for result in found[kind]["results"]]


@pytest.mark.parametrize("text", ["wind", "WIND", "Wind", "north", "foods", "d f"])
def test_text_anywhere_in_a_name_finds_it_ignoring_case(client: TestClient, text: str):
    add(client, "organizations", name="Northwind Foods")
    add(client, "organizations", name="Ashby Theatre")
    assert names(search(client, text)) == ["Northwind Foods"]


@pytest.mark.parametrize("text", ["élan", "ÉLAN", "cafés", "STRASSE"])
def test_case_is_ignored_in_every_alphabet_the_same_way_on_any_database(client: TestClient, text: str):
    add(client, "organizations", name="Élan Cafés, Hauptstraße")
    assert names(search(client, text)) == ["Élan Cafés, Hauptstraße"]


def test_the_text_is_matched_as_it_is_typed_with_no_wildcards(client: TestClient):
    add(client, "organizations", name="100% Solar")
    add(client, "organizations", name="1000 Solar")
    add(client, "organizations", name="Fifty_Fifty")
    assert names(search(client, "100%")) == ["100% Solar"]
    assert names(search(client, "y_f")) == ["Fifty_Fifty"]
    assert names(search(client, "0_s")) == []


def test_each_kind_is_found_with_a_detail_to_tell_it_apart(client: TestClient):
    organization = add(client, "organizations", name="Calloway Logistics", industry="Logistics")["id"]
    contact = add(client, "contacts", name="Renee Calloway", organization_id=organization)["id"]
    deal = add(client, "deals", name="Calloway depot solar", organization_id=organization, contact_id=contact)["id"]
    assert search(client, "callow") == {
        "organizations": {
            "results": [{"id": organization, "name": "Calloway Logistics", "detail": "Logistics"}],
            "total": 1,
        },
        "contacts": {
            "results": [{"id": contact, "name": "Renee Calloway", "detail": "Calloway Logistics"}],
            "total": 1,
        },
        "deals": {
            "results": [{"id": deal, "name": "Calloway depot solar", "detail": "Calloway Logistics"}],
            "total": 1,
        },
    }


def test_a_record_with_no_industry_or_organization_has_no_detail(client: TestClient):
    for kind in ("organizations", "contacts", "deals"):
        add(client, kind, name="Calloway")
    found = search(client, "callow")
    assert [found[kind]["results"][0]["detail"] for kind in found] == [None, None, None]


def test_only_names_are_searched(client: TestClient):
    organization = add(
        client,
        "organizations",
        name="Northwind Foods",
        industry="Groceries",
        website="shop.example",
        notes="Wants solar",
    )["id"]
    contact = add(
        client,
        "contacts",
        name="Dale Okafor",
        email="dale@northwind.example",
        phone="(503) 555-0108",
        job_title="Buyer",
        organization_id=organization,
    )["id"]
    deal = add(client, "deals", name="Energy audit", organization_id=organization, contact_id=contact)["id"]
    add(client, "activities", deal_id=deal, description="Talked through the quote")
    for text in ["groceries", "shop.example", "solar", "dale@", "555", "buyer", "lead", "quote", "new"]:
        assert search(client, text) == {"organizations": NOTHING, "contacts": NOTHING, "deals": NOTHING}, text
    by_organization = search(client, "northwind")
    assert (names(by_organization), by_organization["contacts"], by_organization["deals"]) == (
        ["Northwind Foods"],
        NOTHING,
        NOTHING,
    )
    assert search(client, "okafor")["deals"] == NOTHING


def test_names_that_start_with_the_text_come_first_then_the_rest_each_in_order_ignoring_case(client: TestClient):
    for name in [
        "northwind Foods",
        "windsor Motors",
        "Eastwind Travel",
        "Windmill Bakery",
        "Ashby Theatre",
        "WINDY Ridge",
    ]:
        add(client, "organizations", name=name)
    assert names(search(client, "wind")) == [
        "Windmill Bakery",
        "windsor Motors",
        "WINDY Ridge",
        "Eastwind Travel",
        "northwind Foods",
    ]


def test_names_that_sort_the_same_come_in_the_order_they_were_added(client: TestClient):
    first = add(client, "contacts", name="Sam Windsor")["id"]
    second = add(client, "contacts", name="sam windsor")["id"]
    third = add(client, "contacts", name="SAM WINDSOR")["id"]
    assert [result["id"] for result in search(client, "sam")["contacts"]["results"]] == [first, second, third]


def test_a_kind_gives_five_results_at_most_with_the_number_of_matches(client: TestClient):
    for number in reversed(range(7)):
        add(client, "deals", name=f"Solar roof {number}")
    add(client, "deals", name="Heat pump")
    add(client, "contacts", name="Mina Solari")
    found = search(client, "solar")
    assert names(found, "deals") == [f"Solar roof {number}" for number in range(5)]
    assert found["deals"]["total"] == 7
    assert (found["contacts"]["total"], found["organizations"]) == (1, NOTHING)


def test_spaces_around_the_text_are_ignored_and_a_space_inside_it_counts(client: TestClient):
    add(client, "organizations", name="Northwind Foods")
    assert names(search(client, "  wind ")) == ["Northwind Foods"]
    assert names(search(client, " wind foods\t")) == ["Northwind Foods"]
    assert names(search(client, "windfoods")) == []


@pytest.mark.parametrize("text", ["", "w", " w ", "   ", "\tw\n"])
def test_fewer_than_two_characters_is_refused(client: TestClient, text: str):
    add(client, "organizations", name="Northwind Foods")
    assert client.get("/api/search", params={"q": text}).status_code == 422


def test_a_search_for_nothing_at_all_is_refused(client: TestClient):
    assert client.get("/api/search").status_code == 422


def test_what_someone_else_saved_a_moment_ago_is_found(client: TestClient, app: FastAPI):
    morgan = client_as(app, MORGAN)
    aardvark = add(morgan, "organizations", name="Aardvark Foods")["id"]
    assert names(search(client, "aard")) == ["Aardvark Foods"]
    edit(morgan, f"organizations/{aardvark}", name="Badger Foods")
    assert (names(search(client, "aard")), names(search(client, "badger"))) == ([], ["Badger Foods"])
    remove(morgan, f"organizations/{aardvark}")
    assert names(search(client, "badger")) == []
