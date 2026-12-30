import importlib
import time

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend import local_auth
from backend.auth import Person, token_check
from backend.local_auth import ISSUER, PASSWORD, TEAMMATES, keys, token_for

check = token_check(keys, ISSUER)


@pytest.fixture
def client() -> TestClient:
    app = FastAPI()
    app.include_router(local_auth.router)
    return TestClient(app)


def sign_in(client: TestClient, email: str, password: str = PASSWORD):
    return client.post("/auth/v1/token", params={"grant_type": "password"}, json={"email": email, "password": password})


def renew(client: TestClient, refresh_token: str):
    return client.post("/auth/v1/token", params={"grant_type": "refresh_token"}, json={"refresh_token": refresh_token})


def test_the_teammates_are_alex_morgan_and_casey_who_has_no_display_name():
    assert [(teammate.name, teammate.email) for teammate in TEAMMATES] == [
        ("Alex Rivera", "alex@accountable.example"),
        ("Morgan Ellis", "morgan@accountable.example"),
        (None, "casey@accountable.example"),
    ]


@pytest.mark.parametrize("teammate", TEAMMATES, ids=lambda teammate: teammate.email)
def test_each_teammate_signs_in_with_the_made_up_password(client: TestClient, teammate: Person):
    response = sign_in(client, teammate.email)
    session = response.json()
    assert response.status_code == 200
    assert check(session["access_token"]) == teammate
    assert (session["token_type"], session["expires_in"]) == ("bearer", 3600)
    assert session["expires_at"] == pytest.approx(time.time() + 3600, abs=5)
    assert (session["user"]["id"], session["user"]["email"]) == (teammate.id, teammate.email)
    assert session["user"]["user_metadata"].get("display_name") == teammate.name


@pytest.mark.parametrize(
    ("email", "password"), [("alex@accountable.example", "wrong"), ("nobody@accountable.example", PASSWORD), ("", "")]
)
def test_a_wrong_password_or_an_unknown_email_is_refused_as_supabase_does(
    client: TestClient, email: str, password: str
):
    response = sign_in(client, email, password)
    assert (response.status_code, response.json()["error_code"]) == (400, "invalid_credentials")


def test_a_session_can_be_renewed_and_signed_out(client: TestClient):
    session = sign_in(client, "morgan@accountable.example").json()
    renewed = renew(client, session["refresh_token"])
    assert renewed.status_code == 200
    assert check(renewed.json()["access_token"]).name == "Morgan Ellis"
    signed_out = client.post(
        "/auth/v1/logout", params={"scope": "global"}, headers={"Authorization": f"Bearer {session['access_token']}"}
    )
    assert signed_out.status_code == 204


def test_a_made_up_session_cant_be_renewed(client: TestClient):
    assert renew(client, "made-up").status_code == 400


def test_a_token_made_before_a_restart_still_works():
    token = token_for(TEAMMATES[0])
    restarted = importlib.reload(local_auth)
    assert token_check(restarted.keys, restarted.ISSUER)(token) == TEAMMATES[0]


def test_the_sign_in_screen_can_list_the_teammates_and_their_password(client: TestClient):
    assert client.get("/auth/teammates").json() == {
        "password": "accountable",
        "teammates": [
            {"name": "Alex Rivera", "email": "alex@accountable.example"},
            {"name": "Morgan Ellis", "email": "morgan@accountable.example"},
            {"name": None, "email": "casey@accountable.example"},
        ],
    }
