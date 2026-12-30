"""The people who have saved something, and who added and last changed each record."""

from typing import Annotated

from fastapi import Depends
from sqlalchemy import Column, FromClause, Select, String, Table, func, insert, update

from backend.auth import Me
from backend.db import Db, metadata

# Our own list, kept up to date from each person's token. The id is the one Supabase gave them.
users = Table(
    "users",
    metadata,
    Column("id", String, primary_key=True),
    Column("email", String, nullable=False),
    Column("name", String),
)


def who_changed() -> list[Column]:
    """The two columns of a table whose rows record who added and last changed them. Both are a user's id."""
    return [Column("added_by", String), Column("changed_by", String)]


def bring_up_to_date(db: Db, person: Me) -> str:
    """Saves the person's email and display name as their token has them, so a new name shows on all they've done."""
    as_now = {"email": person.email, "name": person.name}
    is_known = db.execute(update(users).where(users.c.id == person.id).values(as_now)).rowcount
    if not is_known:
        db.execute(insert(users).values(id=person.id, **as_now))
    return person.id


# For a route that saves: the id of the person saving, whose own row is saved first.
Saver = Annotated[str, Depends(bring_up_to_date)]


def shown_name(person: FromClause):
    """A person's display name, or their email without one."""
    return func.coalesce(person.c.name, person.c.email)


def with_names(query: Select, table: Table) -> Select:
    """Adds the names of who added each row and who last changed it. The sample data has neither."""
    adder, changer = users.alias("adder"), users.alias("changer")
    return (
        query.add_columns(shown_name(adder).label("added_by_name"), shown_name(changer).label("changed_by_name"))
        .outerjoin(adder, table.c.added_by == adder.c.id)
        .outerjoin(changer, table.c.changed_by == changer.c.id)
    )
