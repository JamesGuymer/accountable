from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, select, update

from backend.crm.contacts import contact_rows
from backend.crm.deals import deal_rows
from backend.crm.schemas import Id, NewOrganization, OrganizationDetail, OrganizationEdit, OrganizationRow
from backend.crm.stages import OPEN_STAGES
from backend.crm.tables import contacts, deals, organizations
from backend.db import Db, Now, insert_row, only
from backend.people import Saver, with_names

router = APIRouter(prefix="/organizations", tags=["organizations"])

contact_count = select(func.count()).where(contacts.c.organization_id == organizations.c.id)
deal_count = select(func.count()).where(deals.c.organization_id == organizations.c.id)

ROWS = with_names(
    select(
        organizations,
        contact_count.scalar_subquery().label("contact_count"),
        deal_count.scalar_subquery().label("deal_count"),
        deal_count.where(deals.c.stage.in_(OPEN_STAGES)).scalar_subquery().label("open_deal_count"),
    ),
    organizations,
).order_by(organizations.c.id)


def organization_rows(connection: Connection, *conditions) -> list[dict]:
    return [dict(row) for row in connection.execute(ROWS.where(*conditions)).mappings()]


def find(connection: Connection, id: int) -> dict:
    return only(organization_rows(connection, organizations.c.id == id), "organization")


@router.get("", response_model=list[OrganizationRow])
def list_organizations(db: Db):
    return organization_rows(db)


@router.get("/{id}", response_model=OrganizationDetail)
def get_organization(id: Id, db: Db):
    return {
        **find(db, id),
        "contacts": contact_rows(db, contacts.c.organization_id == id),
        "deals": deal_rows(db, deals.c.organization_id == id),
    }


@router.post("", response_model=OrganizationRow, status_code=201)
def add_organization(organization: NewOrganization, db: Db, now: Now, saver: Saver):
    id = insert_row(db, organizations, **organization.model_dump(), created_at=now, added_by=saver, changed_by=saver)
    return find(db, id)


@router.patch("/{id}", response_model=OrganizationRow)
def edit_organization(id: Id, organization: OrganizationEdit, db: Db, saver: Saver):
    find(db, id)
    if fields := organization.model_dump(exclude_unset=True):
        db.execute(update(organizations).where(organizations.c.id == id).values(fields | {"changed_by": saver}))
    return find(db, id)


@router.delete("/{id}", status_code=204)
def delete_organization(id: Id, db: Db, saver: Saver) -> None:
    find(db, id)
    db.execute(delete(organizations).where(organizations.c.id == id))
