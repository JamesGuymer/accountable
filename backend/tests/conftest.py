import shutil
from collections.abc import Iterator
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Connection, Engine

from backend.app import create_app
from backend.auth import Person
from backend.db import current_time, open_engine
from backend.local_auth import TEAMMATES, token_for
from backend.migrations import migrate

NEW_YORK = timezone(timedelta(hours=-5))
NOW = datetime(2026, 12, 26, 14, 30, tzinfo=NEW_YORK)
TODAY = NOW.date()
ALEX, MORGAN, CASEY = TEAMMATES


@pytest.fixture(autouse=True)
def without_the_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    """No test reaches Supabase, whatever the shell has set."""
    for setting in ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"):
        monkeypatch.delenv(setting, raising=False)


@pytest.fixture(scope="session")
def migrated(tmp_path_factory: pytest.TempPathFactory) -> Path:
    """A database with its tables and nothing in them. It's migrated once, and each test copies it."""
    path = tmp_path_factory.mktemp("migrated") / "empty.db"
    engine = open_engine(path)
    with engine.execution_options(saving=True).begin() as connection:
        migrate(connection)
    engine.dispose()
    return path


@pytest.fixture
def path(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A new database file for the app to use."""
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


@pytest.fixture
def engine(path: Path, migrated: Path) -> Iterator[Engine]:
    """A database with its tables and nothing in them."""
    shutil.copy(migrated, path)
    engine = open_engine(path)
    yield engine
    engine.dispose()


@pytest.fixture
def db(engine: Engine) -> Iterator[Connection]:
    with engine.begin() as connection:
        yield connection


@pytest.fixture
def app(engine: Engine) -> FastAPI:
    """The app on an empty database, at a fixed time."""
    app = create_app()
    app.dependency_overrides[current_time] = lambda: NOW
    return app


def client_as(app: FastAPI, teammate: Person) -> TestClient:
    """A client signed in as one of the made-up teammates."""
    signed_in = {"Authorization": f"Bearer {token_for(teammate)}"}
    return TestClient(app, base_url="http://localhost", headers=signed_in)


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    return client_as(app, ALEX)


def add(client: TestClient, kind: str, **fields) -> dict:
    """Adds a record through the API. Names and required fields have defaults."""
    defaults = {
        "organizations": {"name": "Northwind Foods"},
        "contacts": {"name": "Dale Okafor"},
        "deals": {"name": "Energy audit", "value": 1000},
        "activities": {"type": "note", "description": "Called"},
    }
    response = client.post(f"/api/{kind}", json=defaults[kind] | fields)
    assert response.status_code == 201, response.text
    return response.json()


def get(client: TestClient, path: str) -> Any:
    response = client.get(f"/api/{path}")
    assert response.status_code == 200, response.text
    return response.json()


def edit(client: TestClient, path: str, **fields) -> dict:
    response = client.patch(f"/api/{path}", json=fields)
    assert response.status_code == 200, response.text
    return response.json()


def remove(client: TestClient, path: str) -> None:
    assert client.delete(f"/api/{path}").status_code == 204
