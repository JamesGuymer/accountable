import re
import sqlite3
from contextlib import closing
from pathlib import Path

from sqlalchemy import Engine, inspect, select

from backend import migrations
from backend.crm.tables import activities, contacts, deals, organizations, stage_changes
from backend.db import metadata, open_engine

# What the app created before it had sign-in or migrations.
BEFORE_SIGN_IN = """
CREATE TABLE organizations (
    id INTEGER NOT NULL, name VARCHAR NOT NULL, website VARCHAR, industry VARCHAR, notes VARCHAR,
    created_at DATETIME NOT NULL, PRIMARY KEY (id)
);
CREATE TABLE contacts (
    id INTEGER NOT NULL, name VARCHAR NOT NULL, email VARCHAR, phone VARCHAR, job_title VARCHAR,
    status VARCHAR NOT NULL, organization_id INTEGER, created_at DATETIME NOT NULL, PRIMARY KEY (id),
    FOREIGN KEY(organization_id) REFERENCES organizations (id) ON DELETE SET NULL
);
CREATE INDEX ix_contacts_organization_id ON contacts (organization_id);
CREATE TABLE deals (
    id INTEGER NOT NULL, name VARCHAR NOT NULL, organization_id INTEGER, contact_id INTEGER, stage VARCHAR NOT NULL,
    value INTEGER NOT NULL, probability INTEGER NOT NULL, expected_close_on DATE, closed_on DATE,
    position INTEGER NOT NULL, created_at DATETIME NOT NULL, PRIMARY KEY (id),
    FOREIGN KEY(organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
    FOREIGN KEY(contact_id) REFERENCES contacts (id) ON DELETE SET NULL
);
CREATE INDEX ix_deals_contact_id ON deals (contact_id);
CREATE INDEX ix_deals_organization_id ON deals (organization_id);
CREATE TABLE activities (
    id INTEGER NOT NULL, type VARCHAR NOT NULL, contact_id INTEGER, deal_id INTEGER, description VARCHAR NOT NULL,
    happened_at DATETIME NOT NULL, follow_up_on DATE, done BOOLEAN NOT NULL, PRIMARY KEY (id),
    CONSTRAINT one_contact_or_deal CHECK ((contact_id IS NULL) != (deal_id IS NULL)),
    FOREIGN KEY(contact_id) REFERENCES contacts (id) ON DELETE CASCADE,
    FOREIGN KEY(deal_id) REFERENCES deals (id) ON DELETE CASCADE
);
CREATE INDEX ix_activities_contact_id ON activities (contact_id);
CREATE INDEX ix_activities_deal_id ON activities (deal_id);
CREATE TABLE stage_changes (
    id INTEGER NOT NULL, deal_id INTEGER NOT NULL, from_stage VARCHAR NOT NULL, to_stage VARCHAR NOT NULL,
    changed_at DATETIME NOT NULL, PRIMARY KEY (id),
    FOREIGN KEY(deal_id) REFERENCES deals (id) ON DELETE CASCADE
);
CREATE INDEX ix_stage_changes_deal_id ON stage_changes (deal_id);

INSERT INTO organizations (name, created_at) VALUES ('Northwind Foods', '2026-12-01 09:00:00');
INSERT INTO contacts (name, status, organization_id, created_at) VALUES ('Dale Okafor', 'lead', 1, '2026-12-01 09:00:00');
INSERT INTO deals (name, organization_id, contact_id, stage, value, probability, position, created_at)
    VALUES ('Energy audit', 1, 1, 'qualified', 1000, 25, 0, '2026-12-01 09:00:00');
INSERT INTO activities (type, deal_id, description, happened_at, done) VALUES ('call', 1, 'Called', '2026-12-02 09:00:00', 0);
INSERT INTO stage_changes (deal_id, from_stage, to_stage, changed_at) VALUES (1, 'new', 'qualified', '2026-12-03 09:00:00');
"""


def migrate(path: Path) -> Engine:
    engine = open_engine(path)
    with engine.execution_options(saving=True).begin() as connection:
        migrations.migrate(connection)
    return engine


def described_by_the_code(path: Path) -> Engine:
    engine = open_engine(path)
    metadata.create_all(engine)
    return engine


def shape(engine: Engine) -> dict:
    """The tables as the database itself describes them, leaving out Alembic's own."""
    look = inspect(engine)
    return {
        table: {
            "columns": {
                column["name"]: (str(column["type"]), column["nullable"]) for column in look.get_columns(table)
            },
            "key": look.get_pk_constraint(table)["constrained_columns"],
            "links": sorted(
                (link["constrained_columns"], link["referred_table"], link["options"])
                for link in look.get_foreign_keys(table)
            ),
            "indexes": sorted((index["name"], index["column_names"]) for index in look.get_indexes(table)),
            "checks": [check["sqltext"] for check in look.get_check_constraints(table)],
        }
        for table in look.get_table_names()
        if table != "alembic_version"
    }


def test_the_migrated_tables_are_the_ones_the_code_describes(tmp_path: Path):
    assert shape(migrate(tmp_path / "migrated.db")) == shape(described_by_the_code(tmp_path / "described.db"))


def test_a_database_from_before_sign_in_keeps_every_row(tmp_path: Path):
    with closing(sqlite3.connect(tmp_path / "old.db")) as old:
        old.executescript(BEFORE_SIGN_IN)
    engine = migrate(tmp_path / "old.db")
    assert shape(engine) == shape(described_by_the_code(tmp_path / "described.db"))
    with engine.connect() as connection:
        kept = [connection.execute(select(table)).one() for table in (organizations, contacts, deals)]
        assert [row.name for row in kept] == ["Northwind Foods", "Dale Okafor", "Energy audit"]
        assert connection.execute(select(activities.c.description)).scalar_one() == "Called"
        assert connection.execute(select(stage_changes.c.to_stage)).scalar_one() == "qualified"


def test_migrating_twice_changes_nothing(tmp_path: Path):
    once = shape(migrate(tmp_path / "twice.db"))
    assert shape(migrate(tmp_path / "twice.db")) == once


def test_every_table_in_postgres_gets_row_level_security():
    statements = migrations.postgres_sql()
    created = set(re.findall(r"CREATE TABLE (?:IF NOT EXISTS )?(\w+)", statements))
    assert created == {"alembic_version", *metadata.tables}
    assert [table for table in created if f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY" not in statements] == []
