"""The database connection, shared by every part of the business."""

import os
import sqlite3
from collections.abc import Iterator, Sequence
from datetime import UTC, datetime
from pathlib import Path
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import (
    URL,
    Connection,
    DateTime,
    Engine,
    MetaData,
    Table,
    TypeDecorator,
    create_engine,
    event,
    func,
    insert,
    make_url,
    select,
)

metadata = MetaData()

# The number every save locks in Postgres. Any number does, as long as all saves use the same one.
SAVING = 5300


class Moment(TypeDecorator):
    """A moment in time. It is stored in UTC and comes back with its zone."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect) -> datetime | None:
        return value and value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect) -> datetime | None:
        return value and value.replace(tzinfo=UTC)


def database_path() -> Path:
    default = Path(__file__).parent / "data" / "accountable.db"
    return Path(os.environ.get("ACCOUNTABLE_DB", default))


def open_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(path)), connect_args={"isolation_level": None})

    @event.listens_for(engine, "connect")
    def enforce_links(connection: sqlite3.Connection, _record) -> None:
        connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)

    @event.listens_for(engine, "begin")
    def start_transaction(connection: Connection) -> None:
        """A save waits its turn before it reads anything. SQLite refuses one that has read and finds another writing."""
        saving = connection.get_execution_options().get("saving", False)
        connection.exec_driver_sql("BEGIN IMMEDIATE" if saving else "BEGIN")

    return engine


def open_postgres(url: str) -> Engine:
    """The shared database. Supabase's pooler allows a few connections, and drops ones left idle."""
    with_psycopg = make_url(url).set(drivername="postgresql+psycopg")
    engine = create_engine(with_psycopg, pool_size=5, max_overflow=0, pool_pre_ping=True)

    @event.listens_for(engine, "begin")
    def wait_for_turn(connection: Connection) -> None:
        """A save holds the lock until its transaction ends, so saves by several people take turns."""
        if connection.get_execution_options().get("saving", False):
            connection.execute(select(func.pg_advisory_xact_lock(SAVING)))

    return engine


def open_transaction(request: Request) -> Iterator[Connection]:
    engine = request.app.state.engine.execution_options(saving=request.method != "GET")
    with engine.begin() as connection:
        yield connection


def current_time() -> datetime:
    """Now in local time, with its zone. "Today" is always its date."""
    return datetime.now().astimezone()


# With the function scope, the transaction is committed before the response is sent.
Db = Annotated[Connection, Depends(open_transaction, scope="function")]
Now = Annotated[datetime, Depends(current_time)]


def insert_row(connection: Connection, table: Table, **values) -> int:
    """Adds a row and returns its id."""
    return connection.execute(insert(table).values(values).returning(table.c.id)).scalar_one()


def only[Row](rows: Sequence[Row], kind: str) -> Row:
    """The one row that was found, or a 404."""
    if not rows:
        raise HTTPException(404, f"This {kind} no longer exists.")
    return rows[0]
