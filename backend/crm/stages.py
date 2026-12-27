"""The stages of a deal, and the rules for changing them."""

from collections.abc import Collection
from datetime import datetime
from typing import Literal

from fastapi import HTTPException
from sqlalchemy import Connection, bindparam, insert, select, update

from backend.crm.tables import contacts, deals, stage_changes

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]

OPEN_STAGES: list[Stage] = ["new", "qualified", "proposal", "negotiation"]
STAGES: list[Stage] = [*OPEN_STAGES, "won", "lost"]

PROBABILITY: dict[Stage, int] = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}


def enter_stage(connection: Connection, deal_id: int, to_stage: Stage, now: datetime, from_stage: Stage | None) -> None:
    """Applies a stage's rules to a deal. `from_stage` is None when the deal is being added."""
    closed_on = None if to_stage in OPEN_STAGES else now.date()
    this_deal = deals.c.id == deal_id
    connection.execute(
        update(deals).where(this_deal).values(stage=to_stage, probability=PROBABILITY[to_stage], closed_on=closed_on)
    )
    if to_stage == "won":
        main_contact = select(deals.c.contact_id).where(this_deal).scalar_subquery()
        connection.execute(update(contacts).where(contacts.c.id == main_contact).values(status="customer"))
    if from_stage:
        connection.execute(
            insert(stage_changes).values(deal_id=deal_id, from_stage=from_stage, to_stage=to_stage, changed_at=now)
        )


def others_in_column(connection: Connection, deal_id: int, stage: Stage) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage, deals.c.id != deal_id).order_by(deals.c.position)
    return list(connection.scalars(query))


def place(connection: Connection, deal_id: int, stage: Stage, before_id: int | None) -> None:
    """Puts a deal above another in its column, or at the end, and renumbers the column from 0."""
    column = others_in_column(connection, deal_id, stage)
    if before_id is not None and before_id not in column:
        raise HTTPException(422, "The deal to sit above is no longer in that column.")
    column.insert(len(column) if before_id is None else column.index(before_id), deal_id)
    connection.execute(
        update(deals).where(deals.c.id == bindparam("deal")).values(position=bindparam("place")),
        [{"deal": id, "place": place} for place, id in enumerate(column)],
    )


def place_on_top(connection: Connection, deal_id: int, stage: Stage) -> None:
    column = others_in_column(connection, deal_id, stage)
    place(connection, deal_id, stage, column[0] if column else None)


def furthest_stage(current: Stage, visited: Collection[Stage]) -> Stage:
    """The furthest open stage a deal has reached. `visited` is every stage in its history."""
    reached = [stage for stage in OPEN_STAGES if stage == current or stage in visited]
    return reached[-1] if reached else "new"
