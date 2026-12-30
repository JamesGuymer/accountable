"""Checks the token that comes with each request, and gives the signed-in person."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Annotated, Any

import jwt
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from fastapi import APIRouter, Depends, HTTPException, Request
from jwt import PyJWKClient, PyJWKClientConnectionError


@dataclass(frozen=True)
class Person:
    """Who a token says is signed in. `name` is their display name, and None without one."""

    id: str
    email: str
    name: str | None


# From a token to the public key that should have signed it.
Keys = Callable[[str], Any]


class KeysUnavailable(Exception):
    """The project's keys couldn't be fetched. That's the server's failure, and says nothing about the token."""


def algorithm_of(key: Any) -> str:
    """The one way a key can have signed: ES256 or RS256. Never HS256, which would take a public key as a shared secret."""
    return "ES256" if isinstance(key, EllipticCurvePublicKey) else "RS256"


def token_check(keys: Keys, issuer: str) -> Callable[[str], Person]:
    """A check of one project's tokens. It raises `jwt.PyJWTError` for a token it refuses."""

    def check(token: str) -> Person:
        key = keys(token)
        claims = jwt.decode(
            token,
            key,
            algorithms=[algorithm_of(key)],
            issuer=issuer,
            audience="authenticated",
            options={"require": ["exp", "iss", "aud", "sub", "email"]},
        )
        display_name = (claims.get("user_metadata") or {}).get("display_name") or ""
        return Person(claims["sub"], claims["email"], display_name.strip() or None)

    return check


def supabase_keys(url: str) -> Keys:
    """The public keys that a Supabase project publishes, fetched when needed and kept for five minutes."""
    published = PyJWKClient(f"{url}/auth/v1/.well-known/jwks.json", lifespan=300)

    def key_for(token: str) -> Any:
        try:
            return published.get_signing_key_from_jwt(token).key
        except PyJWKClientConnectionError as error:
            raise KeysUnavailable(url) from error

    return key_for


def signed_in(request: Request) -> Person:
    """The person whose token came with the request. Nothing else in a request says who they are."""
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    try:
        if scheme.lower() != "bearer":
            raise jwt.InvalidTokenError
        return request.app.state.check_token(token)
    except jwt.PyJWTError:
        raise HTTPException(401, "Sign in to carry on.") from None


Me = Annotated[Person, Depends(signed_in)]

router = APIRouter()


@router.get("/me")
def me(person: Me) -> dict[str, str | None]:
    return {"name": person.name, "email": person.email}
