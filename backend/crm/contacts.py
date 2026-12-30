from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, select, update

from backend.crm.deals import deal_rows
from backend.crm.schemas import ContactDetail, ContactEdit, ContactRow, Id, NewContact, TimelineEntry
from backend.crm.tables import activities, contacts, deals, organizations
from backend.crm.timeline import timeline
from backend.db import Db, Now, insert_row, only
from backend.people import Saver, with_names

router = APIRouter(prefix="/contacts", tags=["contacts"])

deal_count = select(func.count()).where(deals.c.contact_id == contacts.c.id).scalar_subquery()
activity_count = select(func.count()).where(activities.c.contact_id == contacts.c.id).scalar_subquery()

ROWS = with_names(
    select(
        contacts,
        organizations.c.name.label("organization_name"),
        deal_count.label("deal_count"),
        activity_count.label("activity_count"),
    ).outerjoin(organizations),
    contacts,
).order_by(contacts.c.id)


def contact_rows(connection: Connection, *conditions) -> list[dict]:
    return [dict(row) for row in connection.execute(ROWS.where(*conditions)).mappings()]


def find(connection: Connection, id: int) -> dict:
    return only(contact_rows(connection, contacts.c.id == id), "contact")


@router.get("", response_model=list[ContactRow])
def list_contacts(db: Db):
    return contact_rows(db)


@router.get("/{id}", response_model=ContactDetail)
def get_contact(id: Id, db: Db):
    return {**find(db, id), "deals": deal_rows(db, deals.c.contact_id == id)}


@router.get("/{id}/timeline", response_model=list[TimelineEntry])
def get_timeline(id: Id, db: Db):
    find(db, id)
    return timeline(db, contact_id=id)


@router.post("", response_model=ContactRow, status_code=201)
def add_contact(contact: NewContact, db: Db, now: Now, saver: Saver):
    id = insert_row(db, contacts, **contact.model_dump(), created_at=now, added_by=saver, changed_by=saver)
    return find(db, id)


@router.patch("/{id}", response_model=ContactRow)
def edit_contact(id: Id, contact: ContactEdit, db: Db, saver: Saver):
    find(db, id)
    if fields := contact.model_dump(exclude_unset=True):
        db.execute(update(contacts).where(contacts.c.id == id).values(fields | {"changed_by": saver}))
    return find(db, id)


@router.delete("/{id}", status_code=204)
def delete_contact(id: Id, db: Db, saver: Saver) -> None:
    find(db, id)
    db.execute(delete(contacts).where(contacts.c.id == id))
