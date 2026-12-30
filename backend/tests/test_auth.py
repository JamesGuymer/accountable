import base64
import hashlib
import hmac
import json
import time
from collections.abc import Callable

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from fastapi import FastAPI
from fastapi.testclient import TestClient
from jwt import PyJWKClient
from jwt.algorithms import ECAlgorithm

from backend import auth
from backend.auth import Person, supabase_keys, token_check

PROJECT = "https://project.supabase.example"
ISSUER = f"{PROJECT}/auth/v1"
KEY = ec.generate_private_key(ec.SECP256R1())
ANOTHER_KEY = ec.generate_private_key(ec.SECP256R1())
RSA_KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
ALEX = Person("a1b2", "alex@accountable.example", "Alex Rivera")

check = token_check(lambda token: KEY.public_key(), ISSUER)


def claims(**changes) -> dict:
    alex = {"sub": ALEX.id, "email": ALEX.email, "user_metadata": {"display_name": ALEX.name}}
    return {"iss": ISSUER, "aud": "authenticated", "exp": int(time.time()) + 3600, **alex} | changes


def without(claim: str) -> dict:
    return {name: value for name, value in claims().items() if name != claim}


def signed(claims: dict, key=KEY, algorithm: str = "ES256", kid: str | None = None) -> str:
    return jwt.encode(claims, key, algorithm=algorithm, headers={"kid": kid} if kid else None)


def signed_with_the_public_key_as_a_shared_secret() -> str:
    """A check that also took HS256 would accept this, because anyone can read the public key."""

    def encode(part: bytes) -> bytes:
        return base64.urlsafe_b64encode(part).rstrip(b"=")

    public_key = KEY.public_key().public_bytes(Encoding.PEM, PublicFormat.SubjectPublicKeyInfo)
    unsigned = (
        encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()) + b"." + encode(json.dumps(claims()).encode())
    )
    return (unsigned + b"." + encode(hmac.new(public_key, unsigned, hashlib.sha256).digest())).decode()


BAD_TOKENS: dict[str, Callable[[], str]] = {
    "made up": lambda: "not-a-token",
    "expired": lambda: signed(claims(exp=int(time.time()) - 1)),
    "with no expiry": lambda: signed(without("exp")),
    "signed with another key": lambda: signed(claims(), ANOTHER_KEY),
    "signed with another kind of key": lambda: signed(claims(), RSA_KEY, "RS256"),
    "for another issuer": lambda: signed(claims(iss="https://other.supabase.example/auth/v1")),
    "for another audience": lambda: signed(claims(aud="anon")),
    "with nobody in it": lambda: signed(without("sub")),
    "signed with the public key as a shared secret": signed_with_the_public_key_as_a_shared_secret,
}


@pytest.fixture
def app() -> FastAPI:
    app = FastAPI()
    app.state.check_token = check
    app.include_router(auth.router, prefix="/api")
    return app


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    return TestClient(app, raise_server_exceptions=False)


def me(client: TestClient, authorization: str | None):
    return client.get("/api/me", headers={"Authorization": authorization} if authorization else None)


def test_a_token_gives_the_persons_id_email_and_display_name():
    assert check(signed(claims())) == ALEX


@pytest.mark.parametrize("metadata", [None, {}, {"display_name": ""}, {"display_name": "  "}])
def test_someone_without_a_display_name_has_no_name(metadata: dict | None):
    assert check(signed(claims(user_metadata=metadata))) == Person(ALEX.id, ALEX.email, None)


def test_a_token_signed_with_rs256_is_accepted_too():
    check = token_check(lambda token: RSA_KEY.public_key(), ISSUER)
    assert check(signed(claims(), RSA_KEY, "RS256")) == ALEX


def test_me_gives_the_name_and_email(client: TestClient):
    response = me(client, f"Bearer {signed(claims())}")
    assert (response.status_code, response.json()) == (
        200,
        {"name": "Alex Rivera", "email": "alex@accountable.example"},
    )


@pytest.mark.parametrize("kind", BAD_TOKENS)
def test_a_bad_token_is_refused(client: TestClient, kind: str):
    response = me(client, f"Bearer {BAD_TOKENS[kind]()}")
    assert (response.status_code, response.json()) == (401, {"detail": "Sign in to carry on."})


@pytest.mark.parametrize("authorization", [None, "", "Bearer", f"Basic {signed(claims())}", signed(claims())])
def test_a_request_without_a_token_is_refused(client: TestClient, authorization: str | None):
    response = me(client, authorization)
    assert (response.status_code, response.json()) == (401, {"detail": "Sign in to carry on."})


def published(*keys: tuple[str, ec.EllipticCurvePrivateKey]) -> dict:
    """The public keys, as a Supabase project lists them."""
    return {
        "keys": [
            ECAlgorithm.to_jwk(key.public_key(), as_dict=True) | {"kid": kid, "alg": "ES256", "use": "sig"}
            for kid, key in keys
        ]
    }


def test_supabases_keys_are_fetched_once_and_kept(app: FastAPI, client: TestClient, monkeypatch: pytest.MonkeyPatch):
    fetched = []

    def fetch(self: PyJWKClient) -> dict:
        fetched.append(self.uri)
        return published(("first", KEY))

    monkeypatch.setattr(PyJWKClient, "fetch_data", fetch)
    app.state.check_token = token_check(supabase_keys(PROJECT), ISSUER)
    for _ in range(3):
        assert me(client, f"Bearer {signed(claims(), kid='first')}").status_code == 200
    assert fetched == [f"{PROJECT}/auth/v1/.well-known/jwks.json"]
    assert me(client, f"Bearer {signed(claims(), ANOTHER_KEY, kid='unknown')}").status_code == 401
    assert me(client, "Bearer not-a-token").status_code == 401


def test_when_the_keys_cant_be_fetched_nobody_is_signed_out(app: FastAPI, client: TestClient):
    """A 401 would send everyone to the sign-in screen, when it's the server that failed."""
    app.state.check_token = token_check(supabase_keys("http://127.0.0.1:9"), "http://127.0.0.1:9/auth/v1")
    assert me(client, f"Bearer {signed(claims(), kid='first')}").status_code == 500
