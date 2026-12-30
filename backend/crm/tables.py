from sqlalchemy import Boolean, CheckConstraint, Column, Date, ForeignKey, Integer, String, Table

from backend.db import Moment, metadata
from backend.people import who_changed


def link(name: str, target: str, ondelete: str, **options) -> Column:
    return Column(name, ForeignKey(f"{target}.id", ondelete=ondelete), index=True, **options)


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    Column("created_at", Moment, nullable=False),
    *who_changed(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("status", String, nullable=False),
    link("organization_id", "organizations", "SET NULL"),
    Column("created_at", Moment, nullable=False),
    *who_changed(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    link("organization_id", "organizations", "SET NULL"),
    link("contact_id", "contacts", "SET NULL"),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("expected_close_on", Date),
    Column("closed_on", Date),
    Column("position", Integer, nullable=False),
    Column("created_at", Moment, nullable=False),
    *who_changed(),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    link("contact_id", "contacts", "CASCADE"),
    link("deal_id", "deals", "CASCADE"),
    Column("description", String, nullable=False),
    Column("happened_at", Moment, nullable=False),
    Column("follow_up_on", Date),
    Column("done", Boolean, nullable=False, default=False),
    *who_changed(),
    CheckConstraint("(contact_id IS NULL) != (deal_id IS NULL)", name="one_contact_or_deal"),
)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    link("deal_id", "deals", "CASCADE", nullable=False),
    Column("from_stage", String, nullable=False),
    Column("to_stage", String, nullable=False),
    Column("changed_at", Moment, nullable=False),
)
