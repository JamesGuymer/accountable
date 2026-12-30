"""The local copy's stand-in for Supabase's sign-in. It answers what Supabase's client asks, for made-up teammates."""

import time
from typing import Literal

import jwt
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import APIRouter, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from backend.auth import Person

TEAMMATES = [
    Person("00000000-0000-4000-8000-000000000001", "alex@accountable.example", "Alex Rivera"),
    Person("00000000-0000-4000-8000-000000000002", "morgan@accountable.example", "Morgan Ellis"),
    Person("00000000-0000-4000-8000-000000000003", "casey@accountable.example", None),
]
PASSWORD = "accountable"
ISSUER = "http://localhost/auth/v1"
LIFETIME = 3600

# The signing key is worked out from this number, so signing in lasts through a restart and there's no key file to
# keep. It's no secret: only the local copy trusts it.
KEY_NUMBER = 2026_12_30
SIGNING_KEY = ec.derive_private_key(KEY_NUMBER, ec.SECP256R1())

router = APIRouter(prefix="/auth")


class Grant(BaseModel):
    """What Supabase's client sends to sign in, or to renew a session."""

    email: str = ""
    password: str = ""
    refresh_token: str = ""


def keys(token: str) -> ec.EllipticCurvePublicKey:
    """The public key for every token, as there is one signing key."""
    return SIGNING_KEY.public_key()


def user_metadata(teammate: Person) -> dict:
    return {"display_name": teammate.name} if teammate.name else {}


def token_for(teammate: Person) -> str:
    """A token as Supabase signs them, which lasts an hour."""
    now = int(time.time())
    claims = {
        "iss": ISSUER,
        "aud": "authenticated",
        "role": "authenticated",
        "sub": teammate.id,
        "email": teammate.email,
        "user_metadata": user_metadata(teammate),
        "iat": now,
        "exp": now + LIFETIME,
    }
    return jwt.encode(claims, SIGNING_KEY, algorithm="ES256")


def session(teammate: Person) -> dict:
    """A session as Supabase gives it. The token to renew it with is only the teammate's id."""
    return {
        "access_token": token_for(teammate),
        "token_type": "bearer",
        "expires_in": LIFETIME,
        "expires_at": int(time.time()) + LIFETIME,
        "refresh_token": teammate.id,
        "user": {
            "id": teammate.id,
            "aud": "authenticated",
            "role": "authenticated",
            "email": teammate.email,
            "app_metadata": {},
            "user_metadata": user_metadata(teammate),
            "created_at": "2026-12-30T00:00:00Z",
        },
    }


def who(grant_type: str, given: Grant) -> Person | None:
    if grant_type == "refresh_token":
        return next((teammate for teammate in TEAMMATES if teammate.id == given.refresh_token), None)
    email = given.email.strip().lower()
    return next((teammate for teammate in TEAMMATES if given.password == PASSWORD and teammate.email == email), None)


@router.post("/v1/token")
def grant(grant_type: Literal["password", "refresh_token"], given: Grant):
    teammate = who(grant_type, given)
    if not teammate:
        refusal = {"code": 400, "error_code": "invalid_credentials", "msg": "Invalid login credentials"}
        return JSONResponse(refusal, status_code=400)
    return session(teammate)


@router.post("/v1/logout", status_code=204)
def sign_out() -> Response:
    """There is nothing to end: the browser forgets its session, and the token runs out by itself."""
    return Response(status_code=204)


@router.get("/teammates")
def list_teammates() -> dict:
    """For the sign-in screen, which offers the teammates by name."""
    return {
        "password": PASSWORD,
        "teammates": [{"name": teammate.name, "email": teammate.email} for teammate in TEAMMATES],
    }
