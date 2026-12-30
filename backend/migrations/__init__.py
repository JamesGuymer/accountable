"""The changes to the tables, in order. Alembic runs the ones a database hasn't had yet."""

import io
from pathlib import Path

from alembic import command, op
from alembic.config import Config
from sqlalchemy import Connection


def alembic_config(**options) -> Config:
    config = Config(**options)
    config.set_main_option("script_location", str(Path(__file__).parent))
    return config


def migrate(connection: Connection) -> None:
    """Brings the tables up to date, inside the caller's transaction."""
    config = alembic_config()
    config.attributes["connection"] = connection
    command.upgrade(config, "head")


def postgres_sql() -> str:
    """What the migrations would run on Postgres. Alembic prints it without a database."""
    printed = io.StringIO()
    command.upgrade(alembic_config(output_buffer=printed), "head", sql=True)
    return printed.getvalue()


def secure(*tables: str) -> None:
    """Turns on row-level security, which only Postgres has. With no policies, only the backend can read the tables."""
    if op.get_context().dialect.name == "postgresql":
        for table in tables:
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
