import os
import subprocess
import sys
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, date
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Connection, Engine, QueuePool, delete, event, func, insert, inspect, select

from backend import seed
from backend.app import create_app
from backend.crm.tables import activities, contacts, deals, organizations
from backend.db import Db, database_path, open_engine, open_postgres
from backend.tests.conftest import NOW, add

ROOT = Path(__file__).parents[2]


def count(engine: Engine) -> int:
    with engine.connect() as connection:
        return connection.execute(select(func.count()).select_from(organizations)).scalar_one()


def test_a_new_database_gets_the_sample_data(path: Path):
    assert count(create_app().state.engine) > 0


def test_an_emptied_database_is_not_refilled(path: Path):
    with create_app().state.engine.begin() as connection:
        connection.execute(delete(organizations))
    assert count(create_app().state.engine) == 0


def test_a_setup_that_fails_partway_leaves_nothing_behind(path: Path, monkeypatch: pytest.MonkeyPatch):
    def fill_and_fail(connection, now):
        connection.execute(insert(organizations).values(name="Half done", created_at=now))
        raise RuntimeError("stopped")

    engine = open_engine(path)
    monkeypatch.setattr(seed, "fill", fill_and_fail)
    with pytest.raises(RuntimeError):
        seed.prepare(engine, NOW)
    assert inspect(engine).get_table_names() == []


def test_changes_are_there_after_the_app_is_created_again(path: Path):
    with create_app().state.engine.begin() as connection:
        connection.execute(insert(organizations).values(name="Northwind Foods", created_at=NOW))
    with create_app().state.engine.connect() as connection:
        names = connection.scalars(select(organizations.c.name)).all()
    assert "Northwind Foods" in names


def with_save_route(app: FastAPI) -> FastAPI:
    @app.post("/api/save")
    def save(db: Db) -> str:
        db.execute(insert(organizations).values(name="Northwind Foods", created_at=NOW))
        return "saved"

    return app


def test_a_save_is_stored_before_it_is_reported(engine: Engine):
    app = with_save_route(create_app())
    assert TestClient(app, base_url="http://localhost").post("/api/save").json() == "saved"
    assert count(engine) == 1


def test_a_failed_commit_returns_an_error(engine: Engine):
    app = with_save_route(create_app())

    @event.listens_for(app.state.engine, "commit")
    def fail(connection: Connection):
        raise RuntimeError("the disk is full")

    assert (
        TestClient(app, base_url="http://localhost", raise_server_exceptions=False).post("/api/save").status_code == 500
    )


def test_saves_at_the_same_moment_take_turns(client: TestClient):
    def rename(id: int) -> set[int]:
        return {client.patch(f"/api/deals/{id}", json={"name": f"Audit {n}"}).status_code for n in range(40)}

    deals = [add(client, "deals")["id"] for _ in range(2)]
    with ThreadPoolExecutor() as pool:
        assert list(pool.map(rename, deals)) == [{200}, {200}]


@pytest.mark.parametrize("load", [seed.prepare, seed.reset])
def test_loading_the_sample_data_waits_for_a_save_to_finish(path: Path, load: Callable):
    engine = open_engine(path)
    with ThreadPoolExecutor() as pool:
        with engine.execution_options(saving=True).begin():
            loading = pool.submit(load, engine, NOW)
            with pytest.raises(TimeoutError):
                loading.result(timeout=0.3)
        loading.result()
    assert count(engine) == 25


def test_the_database_file_is_in_the_data_folder_unless_told_otherwise(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("ACCOUNTABLE_DB", raising=False)
    assert database_path() == Path(__file__).parents[1] / "data" / "accountable.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", "/elsewhere/test.db")
    assert database_path() == Path("/elsewhere/test.db")


@pytest.mark.parametrize("scheme", ["postgres", "postgresql"])
def test_the_shared_database_is_reached_with_psycopg_and_at_most_five_connections(scheme: str):
    """Nothing connects until the first query, so this needs no database."""
    engine = open_postgres(f"{scheme}://team@pooler.example:5432/postgres")
    assert (engine.dialect.name, engine.driver) == ("postgresql", "psycopg")
    assert isinstance(engine.pool, QueuePool)
    assert (engine.pool.size(), engine.pool._max_overflow) == (5, 0)


def test_the_local_copy_opens_its_own_file_whatever_the_shared_database_is(path: Path, monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://team@pooler.example:5432/postgres")
    engine = create_app().state.engine
    assert (engine.dialect.name, engine.url.database) == ("sqlite", str(path))


def test_an_amount_date_and_time_come_back_as_they_went_in(db: Connection):
    deal = {"name": "Audit", "stage": "new", "value": 48_000, "probability": 10, "position": 0}
    db.execute(insert(deals).values(**deal, expected_close_on=date(2027, 1, 12), created_at=NOW))
    row = db.execute(select(deals)).one()
    assert (row.value, row.expected_close_on, row.created_at) == (48_000, date(2027, 1, 12), NOW)
    assert row.created_at.tzinfo is UTC
    assert str(row.created_at) == "2026-12-26 19:30:00+00:00"


def test_an_activity_belongs_to_exactly_one_contact_or_deal(db: Connection):
    db.execute(insert(contacts).values(id=1, name="Dale", status="lead", created_at=NOW))
    db.execute(
        insert(deals).values(id=1, name="Audit", stage="new", value=0, probability=10, position=0, created_at=NOW)
    )
    note = {"type": "note", "description": "Called", "happened_at": NOW, "done": False}
    for links in [{}, {"contact_id": 1, "deal_id": 1}]:
        with pytest.raises(Exception, match="CHECK constraint"), db.begin_nested():
            db.execute(insert(activities).values(**note, **links))


def test_now_is_in_the_time_zone_of_this_computer():
    """A new process reads the zone from TZ when it starts, on Windows too. "JST-9" is Tokyo, 9 hours ahead."""
    show_offset = "from backend.db import current_time; print(current_time().utcoffset())"
    command = [sys.executable, "-c", show_offset]
    offset = subprocess.check_output(command, cwd=ROOT, env=os.environ | {"TZ": "JST-9"}, text=True)
    assert offset.strip() == "9:00:00"
