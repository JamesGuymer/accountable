from fastapi import APIRouter
from sqlalchemy import Connection, delete, insert, update

from backend.crm.schemas import ActivityEdit, Id, NewActivity, TimelineEntry
from backend.crm.tables import activities
from backend.crm.timeline import ACTIVITIES, activity_entry
from backend.db import Db, Now, only

router = APIRouter(prefix="/activities", tags=["activities"])


def find(connection: Connection, id: int) -> dict:
    return activity_entry(only(connection.execute(ACTIVITIES.where(activities.c.id == id)).all(), "activity"))


def save(connection: Connection, id: int, fields: dict) -> None:
    """Without a follow-up date there is nothing to be done."""
    this_activity = activities.c.id == id
    if fields:
        connection.execute(update(activities).where(this_activity).values(fields))
    connection.execute(update(activities).where(this_activity, activities.c.follow_up_on.is_(None)).values(done=False))


@router.post("", response_model=TimelineEntry, status_code=201)
def add_activity(activity: NewActivity, db: Db, now: Now):
    values = {"happened_at": now} | activity.model_dump(exclude_unset=True)
    id = db.execute(insert(activities).values(values)).inserted_primary_key[0]
    save(db, id, {})
    return find(db, id)


@router.patch("/{id}", response_model=TimelineEntry)
def edit_activity(id: Id, activity: ActivityEdit, db: Db):
    find(db, id)
    save(db, id, activity.model_dump(exclude_unset=True))
    return find(db, id)


@router.delete("/{id}", status_code=204)
def delete_activity(id: Id, db: Db) -> None:
    find(db, id)
    db.execute(delete(activities).where(activities.c.id == id))
