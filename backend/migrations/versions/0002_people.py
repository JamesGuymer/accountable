"""The people who have saved something, and who added and last changed each record."""

import sqlalchemy as sa
from alembic import op

from backend.migrations import secure

revision = "0002"
down_revision = "0001"


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String, primary_key=True),
        sa.Column("email", sa.String, nullable=False),
        sa.Column("name", sa.String),
    )
    secure("users")
    # With no foreign key: SQLite can only add one by rebuilding the table.
    for table in ("organizations", "contacts", "deals", "activities"):
        op.add_column(table, sa.Column("added_by", sa.String))
        op.add_column(table, sa.Column("changed_by", sa.String))
