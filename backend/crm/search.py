"""Finds organizations, contacts and deals by name, from any page."""

from collections.abc import Iterable

from fastapi import APIRouter
from sqlalchemy import Connection, Row, select

from backend.crm.schemas import SearchResults, SearchText
from backend.crm.tables import contacts, deals, organizations
from backend.db import Db

router = APIRouter(prefix="/search", tags=["search"])

SHOWN = 5

# Each kind's names, with the detail that tells two of the same name apart.
NAMES = {
    "organizations": select(organizations.c.id, organizations.c.name, organizations.c.industry.label("detail")),
    "contacts": select(contacts.c.id, contacts.c.name, organizations.c.name.label("detail")).outerjoin(
        organizations, contacts.c.organization_id == organizations.c.id
    ),
    "deals": select(deals.c.id, deals.c.name, organizations.c.name.label("detail")).outerjoin(
        organizations, deals.c.organization_id == organizations.c.id
    ),
}


def matching(rows: Iterable[Row], text: str) -> list[Row]:
    """The rows with the text in their name: first the names that start with it, then the rest, each in order."""
    wanted = text.casefold()
    found = [(row.name.casefold(), row) for row in rows]
    found = [(name, row) for name, row in found if wanted in name]
    found.sort(key=lambda match: (not match[0].startswith(wanted), match[0], match[1].id))
    return [row for _, row in found]


def search(connection: Connection, text: str) -> dict:
    """
    The first few of each kind whose name holds the text, and how many there are. The matching is done here and not
    by the database, because SQLite and Postgres ignore case differently.
    """
    found = {kind: matching(connection.execute(names), text) for kind, names in NAMES.items()}
    return {kind: {"results": rows[:SHOWN], "total": len(rows)} for kind, rows in found.items()}


@router.get("", response_model=SearchResults)
def search_names(q: SearchText, db: Db):
    return search(db, q)
