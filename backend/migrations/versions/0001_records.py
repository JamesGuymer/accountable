"""The five tables of records, as they were before sign-in."""

import sqlalchemy as sa
from alembic import op

from backend.migrations import secure

revision = "0001"
down_revision = None

LINKS = [
    ("contacts", "organization_id"),
    ("deals", "organization_id"),
    ("deals", "contact_id"),
    ("activities", "contact_id"),
    ("activities", "deal_id"),
    ("stage_changes", "deal_id"),
]


def id_column() -> sa.Column:
    return sa.Column("id", sa.Integer, primary_key=True)


def link(name: str, target: str, ondelete: str, **options) -> sa.Column:
    return sa.Column(name, sa.Integer, sa.ForeignKey(f"{target}.id", ondelete=ondelete), **options)


def upgrade() -> None:
    """Each table and index is created only if it isn't there, so a database from before sign-in keeps its data."""
    op.create_table(
        "organizations",
        id_column(),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("website", sa.String),
        sa.Column("industry", sa.String),
        sa.Column("notes", sa.String),
        sa.Column("created_at", sa.DateTime, nullable=False),
        if_not_exists=True,
    )
    op.create_table(
        "contacts",
        id_column(),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("email", sa.String),
        sa.Column("phone", sa.String),
        sa.Column("job_title", sa.String),
        sa.Column("status", sa.String, nullable=False),
        link("organization_id", "organizations", "SET NULL"),
        sa.Column("created_at", sa.DateTime, nullable=False),
        if_not_exists=True,
    )
    op.create_table(
        "deals",
        id_column(),
        sa.Column("name", sa.String, nullable=False),
        link("organization_id", "organizations", "SET NULL"),
        link("contact_id", "contacts", "SET NULL"),
        sa.Column("stage", sa.String, nullable=False),
        sa.Column("value", sa.Integer, nullable=False),
        sa.Column("probability", sa.Integer, nullable=False),
        sa.Column("expected_close_on", sa.Date),
        sa.Column("closed_on", sa.Date),
        sa.Column("position", sa.Integer, nullable=False),
        sa.Column("created_at", sa.DateTime, nullable=False),
        if_not_exists=True,
    )
    op.create_table(
        "activities",
        id_column(),
        sa.Column("type", sa.String, nullable=False),
        link("contact_id", "contacts", "CASCADE"),
        link("deal_id", "deals", "CASCADE"),
        sa.Column("description", sa.String, nullable=False),
        sa.Column("happened_at", sa.DateTime, nullable=False),
        sa.Column("follow_up_on", sa.Date),
        sa.Column("done", sa.Boolean, nullable=False),
        sa.CheckConstraint("(contact_id IS NULL) != (deal_id IS NULL)", name="one_contact_or_deal"),
        if_not_exists=True,
    )
    op.create_table(
        "stage_changes",
        id_column(),
        link("deal_id", "deals", "CASCADE", nullable=False),
        sa.Column("from_stage", sa.String, nullable=False),
        sa.Column("to_stage", sa.String, nullable=False),
        sa.Column("changed_at", sa.DateTime, nullable=False),
        if_not_exists=True,
    )
    for table, column in LINKS:
        op.create_index(f"ix_{table}_{column}", table, [column], if_not_exists=True)
    secure("organizations", "contacts", "deals", "activities", "stage_changes", "alembic_version")
