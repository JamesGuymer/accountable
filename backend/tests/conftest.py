from collections.abc import Iterator
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Connection, Engine

from backend.app import create_app
from backend.crm import tables  # noqa: F401 - adds the tables to metadata
from backend.db import current_time, metadata, open_engine

NEW_YORK = timezone(timedelta(hours=-5))
NOW = datetime(2026, 12, 26, 14, 30, tzinfo=NEW_YORK)
TODAY = NOW.date()


@pytest.fixture
def path(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """A new database file for the app to use."""
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


@pytest.fixture
def engine(path: Path) -> Iterator[Engine]:
    """A database with its tables and nothing in them."""
    engine = open_engine(path)
    metadata.create_all(engine)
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


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    return TestClient(app, base_url="http://localhost")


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
