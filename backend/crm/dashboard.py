"""The dashboard's figures and lists."""

from collections import defaultdict
from collections.abc import Sequence
from datetime import date, datetime

from fastapi import APIRouter
from sqlalchemy import Connection, Row, func, select

from backend.crm import schemas
from backend.crm.stages import OPEN_STAGES, Stage, furthest_stage
from backend.crm.tables import activities, contacts, deals, organizations, stage_changes
from backend.crm.timeline import ACTIVITIES, activity_entry, recent
from backend.db import Db, Now

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def expected_revenue(rows: list[Row]) -> int:
    """Value times probability, rounded once at the end with halves up, as the browser does."""
    return (sum(deal.value * deal.probability for deal in rows) + 50) // 100


def headline(open_deals: list[Row], this_month: dict) -> dict:
    return {
        "won_revenue": this_month["revenue"],
        "won_deals": this_month["deals"],
        "open_value": sum(deal.value for deal in open_deals),
        "expected_revenue": expected_revenue(open_deals),
    }


def months(won: list[Row], today: date) -> list[dict]:
    """The last 12 months, counting this one, oldest first. A deal counts in the month of its closing date."""
    this_month = today.year * 12 + today.month - 1
    names = [f"{month // 12}-{month % 12 + 1:02}" for month in range(this_month - 11, this_month + 1)]
    values = defaultdict(list)
    for deal in won:
        values[deal.closed_on.isoformat()[:7]].append(deal.value)
    return [{"month": name, "revenue": sum(values[name]), "deals": len(values[name])} for name in names]


def pipeline(open_deals: list[Row]) -> list[dict]:
    by_stage = {stage: [deal for deal in open_deals if deal.stage == stage] for stage in OPEN_STAGES}
    return [
        {
            "stage": stage,
            "deals": len(rows),
            "value": sum(deal.value for deal in rows),
            "expected_revenue": expected_revenue(rows),
        }
        for stage, rows in by_stage.items()
    ]


def share(part: int, whole: int) -> int | None:
    """A whole percentage, rounded with halves up. There is none when the whole is zero."""
    return (200 * part + whole) // (2 * whole) if whole else None


def stages_reached(deal: Row, visited: set[Stage]) -> list[Stage]:
    """Every stage up to the furthest open one, or all of them and Won for a won deal."""
    if deal.stage == "won":
        return [*OPEN_STAGES, "won"]
    return OPEN_STAGES[: OPEN_STAGES.index(furthest_stage(deal.stage, visited)) + 1]


def funnel(rows: Sequence[Row], changes: Sequence[Row]) -> list[dict]:
    visited = defaultdict(set)
    for change in changes:
        visited[change.deal_id] |= {change.from_stage, change.to_stage}
    values = dict.fromkeys([*OPEN_STAGES, "won"], 0)
    for deal in rows:
        for stage in stages_reached(deal, visited[deal.id]):
            values[stage] += deal.value
    shares = [share(after, before) for before, after in zip(values.values(), list(values.values())[1:])]
    return [
        {"stage": stage, "value": value, "moved_on": moved_on}
        for (stage, value), moved_on in zip(values.items(), [*shares, None])
    ]


def follow_ups(connection: Connection) -> list[dict]:
    """Every one that isn't done, with the most overdue first."""
    its_organization = organizations.c.id == func.coalesce(contacts.c.organization_id, deals.c.organization_id)
    query = (
        ACTIVITIES.add_columns(organizations.c.name.label("organization_name"))
        .outerjoin(organizations, its_organization)
        .where(activities.c.follow_up_on.is_not(None), activities.c.done.is_(False))
        .order_by(activities.c.follow_up_on, activities.c.id)
    )
    return [activity_entry(row) | {"organization_name": row.organization_name} for row in connection.execute(query)]


def dashboard(connection: Connection, now: datetime) -> dict:
    rows = connection.execute(select(deals)).all()
    open_deals = [deal for deal in rows if deal.stage in OPEN_STAGES]
    by_month = months([deal for deal in rows if deal.stage == "won"], now.date())
    return {
        "headline": headline(open_deals, by_month[-1]),
        "months": by_month,
        "pipeline": pipeline(open_deals),
        "funnel": funnel(rows, connection.execute(select(stage_changes)).all()),
        "follow_ups": follow_ups(connection),
        "recent": recent(connection, now),
    }


@router.get("", response_model=schemas.Dashboard)
def get_dashboard(db: Db, now: Now):
    return dashboard(db, now)
