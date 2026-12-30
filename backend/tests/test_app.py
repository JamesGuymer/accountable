from dataclasses import replace
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.routing import iter_route_contexts
from fastapi.testclient import TestClient
from jwt import PyJWKClient
from sqlalchemy import Engine

from backend.app import shared_app
from backend.local_auth import PASSWORD, token_for
from backend.settings import Settings
from backend.tests.conftest import ALEX
from backend.tests.test_auth import KEY, PROJECT, claims, published, signed

SETTINGS = Settings("postgresql://unused", PROJECT, "made-up-publishable", render_hostname=None)
PAGE = "<!doctype html><html><head><title>Accountable</title></head><body><div id='root'></div></body></html>"


def api_routes(app: FastAPI) -> list[tuple[str, str]]:
    """Every method and path under /api, read from the app, so a route added later is covered too."""
    routes = [route for route in iter_route_contexts(app.routes) if route.path and route.path.startswith("/api")]
    return [(method, str(route.path).replace("{id}", "1")) for route in routes for method in route.methods or []]


@pytest.fixture
def signed_out(app: FastAPI) -> TestClient:
    return TestClient(app, base_url="http://localhost")


@pytest.mark.parametrize("host", ["localhost:8000", "127.0.0.1:8000"])
def test_requests_to_this_computer_are_answered(client: TestClient, host: str):
    assert client.get("/api/contacts", headers={"host": host}).status_code == 200


def test_requests_addressed_to_another_host_are_refused(client: TestClient):
    """A website can point its own name at this computer, and would then read the data as if it were its own."""
    assert client.get("/api/contacts", headers={"host": "evil.example"}).status_code == 400


def test_every_route_under_api_refuses_a_request_without_a_token(app: FastAPI, signed_out: TestClient):
    routes = api_routes(app)
    assert {("GET", "/api/me"), ("GET", "/api/dashboard"), ("POST", "/api/deals/1/move")} <= set(routes)
    answers = {route: signed_out.request(*route) for route in routes}
    assert {route: answer.status_code for route, answer in answers.items()} == dict.fromkeys(routes, 401)
    assert {answer.text for answer in answers.values()} == {'{"detail":"Sign in to carry on."}'}


@pytest.mark.parametrize("page", ["/docs", "/redoc", "/openapi.json"])
def test_the_documentation_pages_are_off(client: TestClient, page: str):
    assert client.get(page).status_code == 404


def test_the_local_copy_answers_supabases_sign_in_requests(signed_out: TestClient):
    listed = signed_out.get("/auth/teammates").json()
    morgan = {"email": listed["teammates"][1]["email"], "password": PASSWORD}
    session = signed_out.post("/auth/v1/token", params={"grant_type": "password"}, json=morgan).json()
    me = signed_out.get("/api/me", headers={"Authorization": f"Bearer {session['access_token']}"})
    assert me.json() == {"name": "Morgan Ellis", "email": "morgan@accountable.example"}


@pytest.fixture
def dist(tmp_path: Path) -> Path:
    """A built frontend: the page, and one of the files it loads."""
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text(PAGE)
    (dist / "assets" / "app.js").write_text("console.log('Accountable')")
    return dist


@pytest.fixture
def shared(engine: Engine, dist: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    """The shared app, on SQLite. The project's keys are handed over where Supabase would be asked for them."""
    monkeypatch.setattr(PyJWKClient, "fetch_data", lambda self: published(("project", KEY)))
    return TestClient(shared_app(engine, SETTINGS, dist), base_url="http://localhost")


def as_someone(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.parametrize("address", ["/", "/deals/3", "/organizations", "/nowhere/at/all", "/auth/teammates"])
def test_the_shared_app_serves_the_page_at_any_address_outside_the_api(shared: TestClient, address: str):
    response = shared.get(address)
    assert (response.status_code, response.headers["content-type"]) == (200, "text/html; charset=utf-8")
    written = (
        '<head><script>window.accountable = {"supabaseUrl": "https://project.supabase.example", '
        '"supabasePublishableKey": "made-up-publishable"}</script><title>Accountable</title>'
    )
    assert written in response.text
    assert "postgresql" not in response.text


def test_the_shared_app_serves_the_built_files(shared: TestClient):
    response = shared.get("/assets/app.js")
    assert (response.status_code, response.text) == (200, "console.log('Accountable')")
    assert "javascript" in response.headers["content-type"]
    assert shared.get("/assets/missing.js").status_code == 404


@pytest.mark.parametrize("address", ["/api", "/api/nowhere", "/api/deals/1/nowhere"])
def test_an_unknown_address_under_the_api_is_a_404_and_not_the_page(shared: TestClient, address: str):
    response = shared.get(address, headers=as_someone(signed(claims(), kid="project")))
    assert (response.status_code, response.json()) == (404, {"detail": "Not Found"})


def test_the_shared_app_takes_the_projects_tokens_and_refuses_the_stand_ins(shared: TestClient):
    me = shared.get("/api/me", headers=as_someone(signed(claims(), kid="project")))
    assert (me.status_code, me.json()["name"]) == (200, "Alex Rivera")
    assert shared.get("/api/me", headers=as_someone(token_for(ALEX))).status_code == 401
    assert shared.get("/api/me").status_code == 401


def test_the_shared_app_has_none_of_the_stand_ins_routes(shared: TestClient):
    assert isinstance(shared.app, FastAPI)
    assert [route.path for route in iter_route_contexts(shared.app.routes) if str(route.path).startswith("/auth")] == []
    sign_in = {"email": ALEX.email, "password": PASSWORD}
    assert shared.post("/auth/v1/token", params={"grant_type": "password"}, json=sign_in).status_code == 405


def test_the_shared_app_fills_a_new_database(path: Path, dist: Path, monkeypatch: pytest.MonkeyPatch):
    from backend.db import open_engine

    monkeypatch.setattr(PyJWKClient, "fetch_data", lambda self: published(("project", KEY)))
    shared = TestClient(shared_app(open_engine(path), SETTINGS, dist), base_url="http://localhost")
    organizations = shared.get("/api/organizations", headers=as_someone(signed(claims(), kid="project")))
    assert len(organizations.json()) == 25


def test_on_render_the_shared_app_answers_to_the_services_own_host_name(engine: Engine, dist: Path):
    on_render = replace(SETTINGS, render_hostname="accountable.onrender.com")
    shared = TestClient(shared_app(engine, on_render, dist), base_url="https://accountable.onrender.com")
    assert shared.get("/").status_code == 200
    assert shared.get("/", headers={"host": "localhost:10000"}).status_code == 200
    assert shared.get("/", headers={"host": "evil.example"}).status_code == 400


def test_off_render_the_shared_app_answers_only_to_this_computer(shared: TestClient):
    assert shared.get("/", headers={"host": "accountable.onrender.com"}).status_code == 400
