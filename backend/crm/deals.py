from datetime import date

from fastapi import APIRouter, HTTPException
from sqlalchemy import Connection, delete, func, select, update

from backend.crm.schemas import DealEdit, DealRow, Id, Move, NewDeal, TimelineEntry
from backend.crm.stages import OPEN_STAGES, PROBABILITY, Stage, enter_stage, place, place_on_top
from backend.crm.tables import activities, contacts, deals, organizations, stage_changes
from backend.crm.timeline import timeline
from backend.db import Db, Now, insert_row, only
from backend.people import Saver, with_names

router = APIRouter(prefix="/deals", tags=["deals"])

activity_count = select(func.count()).where(activities.c.deal_id == deals.c.id).scalar_subquery()
stage_change_count = select(func.count()).where(stage_changes.c.deal_id == deals.c.id).scalar_subquery()

ROWS = with_names(
    select(
        deals,
        organizations.c.name.label("organization_name"),
        contacts.c.name.label("contact_name"),
        activity_count.label("activity_count"),
        stage_change_count.label("stage_change_count"),
    )
    .outerjoin(organizations, deals.c.organization_id == organizations.c.id)
    .outerjoin(contacts, deals.c.contact_id == contacts.c.id),
    deals,
).order_by(deals.c.id)


def deal_rows(connection: Connection, *conditions) -> list[dict]:
    return [dict(row) for row in connection.execute(ROWS.where(*conditions)).mappings()]


def find(connection: Connection, id: int) -> dict:
    return only(deal_rows(connection, deals.c.id == id), "deal")


def given_by_hand(deal: DealEdit) -> dict:
    """The probability and closing date, if they were sent. They win over the stage's."""
    return deal.model_dump(include={"probability", "closed_on"}, exclude_unset=True)


def check(stage: Stage, given: dict, today: date) -> None:
    """Refuses a probability or closing date that the stage doesn't allow."""
    is_open = stage in OPEN_STAGES
    if not is_open and given.get("probability", PROBABILITY[stage]) != PROBABILITY[stage]:
        raise HTTPException(422, "The probability of a won or lost deal can't be changed.")
    if "closed_on" not in given:
        return
    if is_open and given["closed_on"]:
        raise HTTPException(422, "An open deal has no closing date.")
    if not is_open and not given["closed_on"]:
        raise HTTPException(422, "A won or lost deal needs a closing date.")
    if given["closed_on"] and given["closed_on"] > today:
        raise HTTPException(422, "The closing date can't be in the future.")


def save(connection: Connection, id: int, fields: dict) -> None:
    if fields:
        connection.execute(update(deals).where(deals.c.id == id).values(fields))


@router.get("", response_model=list[DealRow])
def list_deals(db: Db):
    return deal_rows(db)


@router.get("/{id}", response_model=DealRow)
def get_deal(id: Id, db: Db):
    return find(db, id)


@router.get("/{id}/timeline", response_model=list[TimelineEntry])
def get_timeline(id: Id, db: Db):
    find(db, id)
    return timeline(db, deal_id=id)


@router.post("", response_model=DealRow, status_code=201)
def add_deal(deal: NewDeal, db: Db, now: Now, saver: Saver):
    given = given_by_hand(deal)
    check(deal.stage, given, now.date())
    fields = deal.model_dump(exclude={"closed_on"})
    id = insert_row(db, deals, **fields, position=0, created_at=now, added_by=saver, changed_by=saver)
    enter_stage(db, id, deal.stage, now, from_stage=None)
    save(db, id, given)
    place_on_top(db, id, deal.stage)
    return find(db, id)


@router.patch("/{id}", response_model=DealRow)
def edit_deal(id: Id, deal: DealEdit, db: Db, now: Now, saver: Saver):
    """The other fields are saved before the stage, so a contact chosen in the same edit becomes the customer."""
    from_stage = find(db, id)["stage"]
    stage = deal.stage if "stage" in deal.model_fields_set else from_stage
    given = given_by_hand(deal)
    check(stage, given, now.date())
    changed_by = {"changed_by": saver} if deal.model_fields_set else {}
    save(db, id, deal.model_dump(exclude={"stage", "probability", "closed_on"}, exclude_unset=True) | changed_by)
    if stage != from_stage:
        enter_stage(db, id, stage, now, from_stage)
        place_on_top(db, id, stage)
    save(db, id, given)
    return find(db, id)


@router.post("/{id}/move", response_model=DealRow)
def move_deal(id: Id, move: Move, db: Db, now: Now, saver: Saver):
    """Moving a card is a change to its deal, and not to the cards it moves past."""
    from_stage = find(db, id)["stage"]
    save(db, id, {"changed_by": saver})
    if move.stage != from_stage:
        enter_stage(db, id, move.stage, now, from_stage)
    place(db, id, move.stage, move.before_id)
    return find(db, id)


@router.delete("/{id}", status_code=204)
def delete_deal(id: Id, db: Db, saver: Saver) -> None:
    find(db, id)
    db.execute(delete(deals).where(deals.c.id == id))
