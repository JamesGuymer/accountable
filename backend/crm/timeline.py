"""What has happened with a contact or a deal: activities and changes of stage, newest first."""

from datetime import datetime

from sqlalchemy import Connection, Row, select

from backend.crm.tables import activities, contacts, deals, stage_changes
from backend.people import with_names

ACTIVITIES = with_names(
    select(activities, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name"))
    .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
    .outerjoin(deals, activities.c.deal_id == deals.c.id),
    activities,
)
STAGE_CHANGES = select(stage_changes, deals.c.name.label("deal_name")).join(deals)


def linked(id: int | None, name: str | None) -> dict | None:
    return {"id": id, "name": name} if id else None


def activity_entry(row: Row) -> dict:
    return {
        "kind": "activity",
        "id": row.id,
        "moment": row.happened_at,
        "type": row.type,
        "description": row.description,
        "follow_up_on": row.follow_up_on,
        "done": row.done,
        "contact": linked(row.contact_id, row.contact_name),
        "deal": linked(row.deal_id, row.deal_name),
        "added_by_name": row.added_by_name,
        "changed_by_name": row.changed_by_name,
    }


def stage_change_entry(row: Row) -> dict:
    return {
        "kind": "stage_change",
        "id": row.id,
        "moment": row.changed_at,
        "from_stage": row.from_stage,
        "to_stage": row.to_stage,
        "deal": linked(row.deal_id, row.deal_name),
    }


def newest_first(connection: Connection, activity_query, stage_change_query) -> list[dict]:
    entries = [activity_entry(row) for row in connection.execute(activity_query)]
    entries += [stage_change_entry(row) for row in connection.execute(stage_change_query)]
    return sorted(entries, key=lambda entry: (entry["moment"], entry["id"]), reverse=True)


def timeline(connection: Connection, contact_id: int | None = None, deal_id: int | None = None) -> list[dict]:
    """A deal's timeline, or a contact's, which includes the deals where they are the main contact."""
    if deal_id:
        return newest_first(
            connection,
            ACTIVITIES.where(activities.c.deal_id == deal_id),
            STAGE_CHANGES.where(stage_changes.c.deal_id == deal_id),
        )
    their_deals = deals.c.contact_id == contact_id
    return newest_first(
        connection,
        ACTIVITIES.where((activities.c.contact_id == contact_id) | their_deals),
        STAGE_CHANGES.where(their_deals),
    )


def recent(connection: Connection, now: datetime, limit: int = 10) -> list[dict]:
    """The latest entries of all, leaving out activities that haven't happened yet."""
    entries = newest_first(
        connection,
        ACTIVITIES.where(activities.c.happened_at <= now).order_by(activities.c.happened_at.desc()).limit(limit),
        STAGE_CHANGES.order_by(stage_changes.c.changed_at.desc()).limit(limit),
    )
    return entries[:limit]
