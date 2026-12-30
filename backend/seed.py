"""The sample data, dated from the day it's loaded, and the command that resets the database to it."""

import os
from collections import Counter
from collections.abc import Mapping
from datetime import date, datetime, time, timedelta
from itertools import pairwise
from typing import NamedTuple

from sqlalchemy import Connection, Engine, delete, func, insert, inspect, select

from backend.crm.stages import OPEN_STAGES, PROBABILITY, Stage
from backend.crm.tables import activities, contacts, deals, organizations, stage_changes
from backend.db import current_time, database_path, open_engine, open_postgres
from backend.migrations import migrate

# In the order they can be emptied: what links to a table comes before it.
RECORDS = [stage_changes, activities, deals, contacts, organizations]


class Sale(NamedTuple):
    """A sample deal. `closes` is counted in days from today, and `moved` is when it last changed stage."""

    stage: Stage
    name: str
    organization: str
    value: int
    closes: int
    reached: Stage | None = None
    probability: int | None = None
    moved: tuple[int, time] | None = None


# Name, industry, website, notes, then two contacts with their job titles. The first is the main one.
ORGANIZATIONS = [
    ("Pinecrest School District", "Education", "pinecrestschools.example", "Budget year starts in July.",
     "Marisol Reyes", "Facilities Director", "Graham Tully", "Energy Manager"),
    ("The Alder Hotel", "Hospitality", "alderhotel.example", "Independent hotel with 64 rooms.",
     "Priya Nair", "General Manager", "Owen Castellano", "Chief Engineer"),
    ("Meridian Public Library", "Public services", "meridianlibrary.example", None,
     "Helen Ostrander", "Branch Director", "Tomas Vega", "Building Supervisor"),
    ("Mill Street Gym", "Leisure", "millstreetgym.example", "Open from 5 AM, so work has to happen overnight.",
     "Jonah Pike", "Owner", "Cass Whitfield", "Operations Lead"),
    ("Quarry Road Garage", "Automotive", None, "Prefers a phone call to email.",
     "Rosa Delgado", "Owner", "Wendell Marsh", "Workshop Manager"),
    ("Sutter Valley Winery", "Food and drink", "suttervalley.example", "No site visits during harvest.",
     "Claire Beaumont", "Estate Manager", "Dev Anand", "Cellar Master"),
    ("Kestrel Cold Storage", "Logistics", "kestrelcold.example", "Three sites. The oldest needs the most work.",
     "Dale Okafor", "Operations Director", "Mina Sorensen", "Site Manager"),
    ("Ashby Theatre", "Leisure", "ashbytheatre.example", "Dark on Mondays.",
     "Imogen Vance", "Technical Director", "Luis Ferrante", "House Manager"),
    ("Weaver Street Market", "Retail", "weaverstreet.example", None,
     "Naomi Feld", "Store Director", "Andre Bishop", "Maintenance Lead"),
    ("Juniper Dental Group", "Healthcare", "juniperdental.example", "Four clinics on one service plan.",
     "Dr. Samir Haddad", "Managing Partner", "Tess Lindgren", "Practice Manager"),
    ("Larkspur Property Trust", "Property", "larkspurtrust.example", "Board approves anything over $50,000.",
     "Victor Amsel", "Asset Manager", "Jade Romero", "Property Manager"),
    ("Cobalt Laundry Services", "Manufacturing", "cobaltlaundry.example", None,
     "Bettina Krause", "Plant Manager", "Marcus Lyle", "Maintenance Engineer"),
    ("Redfield Orchards", "Agriculture", "redfieldorchards.example", "Has a grant for on-site storage.",
     "Silas Redfield", "Owner", "Anya Petrov", "Finance Manager"),
    ("Calloway Logistics", "Logistics", "callowaylogistics.example", "Wants every depot on solar by 2030.",
     "Renee Calloway", "Chief Operating Officer", "Hugo Lindqvist", "Fleet Manager"),
    ("Brightwater Aquatics", "Leisure", "brightwateraquatics.example", "Pool closes for two weeks in May.",
     "Kofi Mensah", "Center Manager", "Dana Whitlock", "Pool Supervisor"),
    ("Greenhaven Care Homes", "Healthcare", "greenhavencare.example", "Heating can't be off for more than two hours.",
     "Patricia Oyelaran", "Regional Manager", "Sean Kilbride", "Estates Manager"),
    ("Hollis Joinery", "Manufacturing", "hollisjoinery.example", None,
     "Beth Hollis", "Managing Director", "Ravi Menon", "Workshop Lead"),
    ("St. Brendan's Clinic", "Healthcare", "stbrendans.example", "Asked for a case study from another clinic.",
     "Dr. Aoife Brennan", "Clinical Director", "Paul Nakamura", "Facilities Manager"),
    ("Tidewater Brewing", "Food and drink", "tidewaterbrewing.example", "Extending the parking lot next spring.",
     "Mack Sullivan", "Founder", "Irene Costa", "Head of Operations"),
    ("Ironbridge Fabrication", "Manufacturing", "ironbridgefab.example", "Runs two shifts, six days a week.",
     "Leon Abernathy", "Plant Director", "Sofia Marchetti", "Purchasing Manager"),
    ("Dunmore Packaging", "Manufacturing", "dunmorepackaging.example", None,
     "Olga Petersen", "Site Manager", "Nate Holloway", "Buyer"),
    ("Fenwick Print Works", "Manufacturing", "fenwickprint.example", "Roof lease runs out in 2029.",
     "George Fenwick", "Owner", "Lily Tran", "Production Manager"),
    ("Harbor Lane Bakery", "Food and drink", "harborlanebakery.example", "Ovens run from 2 AM to 10 AM.",
     "Amelie Fournier", "Head Baker", "Ben Osei", "Business Manager"),
    ("Copperleaf Nurseries", "Agriculture", "copperleaf.example", None,
     "Walter Dunn", "Owner", "Freya Holm", "Greenhouse Manager"),
    ("Osprey Marine Supply", "Retail", "ospreymarine.example", "Two trucks go electric this year.",
     "Carmen Ibarra", "General Manager", "Theo Blackwood", "Warehouse Lead"),
]  # fmt: skip

# The deals on the board, from the top of each column down.
BOARD = [
    Sale("new", "Rooftop solar, main campus", "Pinecrest School District", 86_000, 83),
    Sale("new", "EV charging, 6 bays", "The Alder Hotel", 31_500, 62),
    Sale("new", "Energy audit", "Meridian Public Library", 4_800, 27),
    Sale("new", "Heat pump install", "Mill Street Gym", 27_000, 69),
    Sale("new", "LED lighting refit", "Quarry Road Garage", 9_400, 48),
    Sale("new", "Battery storage", "Sutter Valley Winery", 44_000, 90),
    Sale("qualified", "Cold room upgrade", "Kestrel Cold Storage", 63_000, 55),
    Sale("qualified", "LED lighting refit", "Ashby Theatre", 17_200, -8),
    Sale("qualified", "Rooftop solar", "Weaver Street Market", 48_500, 62),
    Sale("qualified", "Annual service plan", "Juniper Dental Group", 6_600, 20),
    Sale("qualified", "EV charging, 12 bays", "Larkspur Property Trust", 57_000, 76),
    Sale("qualified", "Laundry heat recovery", "Cobalt Laundry Services", 38_000, 41),
    Sale("proposal", "Battery storage", "Redfield Orchards", 36_000, 39, moved=(0, time(9, 5))),
    Sale("proposal", "Rooftop solar, phase 2", "Calloway Logistics", 92_000, 34),
    Sale("proposal", "Pool heat pump", "Brightwater Aquatics", 52_500, -4),
    Sale("proposal", "Boiler replacement", "Greenhaven Care Homes", 41_000, 25),
    Sale("proposal", "Workshop extraction", "Hollis Joinery", 18_900, 19, probability=60),
    Sale(
        "negotiation", "Heat pump install", "St. Brendan's Clinic", 58_000, 17, probability=85, moved=(3, time(15, 15))
    ),
    Sale("negotiation", "Solar canopy", "Tidewater Brewing", 74_000, -3),
    Sale("negotiation", "Compressed air refit", "Ironbridge Fabrication", 47_500, 13),
    Sale("negotiation", "Annual service plan", "Dunmore Packaging", 12_400, 5),
    Sale("won", "Rooftop solar, phase 1", "Calloway Logistics", 64_000, 0, moved=(0, time(8, 20))),
    Sale("won", "LED lighting refit", "Fenwick Print Works", 21_500, -9, moved=(9, time(17, 10))),
    Sale("won", "Oven heat recovery", "Harbor Lane Bakery", 28_000, -17),
    Sale("won", "Energy audit", "Copperleaf Nurseries", 5_200, -23),
    Sale("won", "EV charging, 4 bays", "Osprey Marine Supply", 23_500, -28),
    Sale("lost", "Battery storage", "Quarry Road Garage", 19_000, -11, "proposal"),
    Sale("lost", "Rooftop solar", "Fenwick Print Works", 71_000, -15, "negotiation"),
    Sale("lost", "LED lighting refit", "Dunmore Packaging", 14_500, -26, "qualified"),
]

# Deals won before then, starting with last month's and going back 11 months.
OLDER_WON = [
    [("Heat pump install", "Pinecrest School District", 41_000), ("Battery storage", "Weaver Street Market", 28_000)],
    [("Rooftop solar", "Kestrel Cold Storage", 52_000), ("Cold room upgrade", "Harbor Lane Bakery", 33_500),
     ("LED lighting refit", "Larkspur Property Trust", 18_500)],
    [("Rooftop solar", "Greenhaven Care Homes", 48_000), ("LED lighting refit", "Mill Street Gym", 19_000)],
    [("Rooftop solar", "Sutter Valley Winery", 45_500), ("Boiler replacement", "The Alder Hotel", 31_000),
     ("Annual service plan", "Kestrel Cold Storage", 12_000)],
    [("Battery storage", "Tidewater Brewing", 28_000)],
    [("Compressed air refit", "Dunmore Packaging", 42_000), ("LED lighting refit", "Hollis Joinery", 19_000)],
    [("Heat pump install", "Brightwater Aquatics", 34_000), ("EV charging, 3 bays", "Juniper Dental Group", 18_000)],
    [("Rooftop solar", "Ironbridge Fabrication", 39_000), ("Boiler replacement", "Ashby Theatre", 27_500),
     ("Annual service plan", "Calloway Logistics", 12_000)],
    [("Cold room upgrade", "Redfield Orchards", 24_000), ("Annual service plan", "Greenhaven Care Homes", 12_000)],
    [("Greenhouse heating", "Copperleaf Nurseries", 26_500), ("LED lighting refit", "Osprey Marine Supply", 15_000)],
    [("Laundry water recycling", "Cobalt Laundry Services", 22_000)],
]  # fmt: skip

OLDER_LOST: list[tuple[Stage, str, str, int]] = [
    ("new", "Battery storage", "Juniper Dental Group", 30_000),
    ("qualified", "Rooftop solar", "Meridian Public Library", 41_000),
    ("proposal", "Rooftop solar", "Hollis Joinery", 55_000),
    ("negotiation", "Heat pump install", "Larkspur Property Trust", 46_000),
    ("new", "EV charging, 2 bays", "Mill Street Gym", 12_000),
    ("qualified", "LED lighting refit", "Cobalt Laundry Services", 18_000),
    ("proposal", "EV charging, 4 bays", "Weaver Street Market", 24_000),
    ("negotiation", "Rooftop solar", "Osprey Marine Supply", 62_000),
    ("new", "Energy audit", "Quarry Road Garage", 8_000),
    ("qualified", "Heat pump install", "Harbor Lane Bakery", 26_000),
    ("proposal", "Battery storage", "Ironbridge Fabrication", 37_000),
    ("negotiation", "LED lighting refit", "The Alder Hotel", 21_000),
    ("new", "Heat pump install", "Fenwick Print Works", 22_000),
    ("qualified", "Energy audit", "Tidewater Brewing", 9_000),
    ("proposal", "Annual service plan", "Pinecrest School District", 16_000),
    ("new", "EV charging, 3 bays", "St. Brendan's Clinic", 15_000),
    ("qualified", "Battery storage", "Copperleaf Nurseries", 33_000),
    ("proposal", "Boiler replacement", "Meridian Public Library", 29_000),
]

# Type, description, what it's about, days ago, time, and when to follow up in days from today.
# "About" is a contact's name, or a deal's name and organization.
RECENT = [
    ("email", "Sent the survey checklist", "Dale Okafor", 0, time(10, 12), None),
    ("call", "Agreed the finance terms", ("Compressed air refit", "Ironbridge Fabrication"), 2, time(16, 20), None),
    ("note", "Wants fittings that dim", "Imogen Vance", 2, time(11, 40), None),
    ("call", "Pool shuts for two weeks in May", ("Pool heat pump", "Brightwater Aquatics"), 4, time(10), None),
    ("email", "Sent the draft service plan", ("Annual service plan", "Dunmore Packaging"), 5, time(13, 45), None),
    ("note", "Budget is approved until June", "Marisol Reyes", 8, time(9, 30), None),
    ("email", "Send the revised canopy quote", ("Solar canopy", "Tidewater Brewing"), 12, time(14, 5), -5),
    ("call", "Call back about pool closure dates", ("Pool heat pump", "Brightwater Aquatics"), 11, time(11, 15), -4),
    ("email", "Check the lighting plan arrived", "Imogen Vance", 13, time(15, 30), -2),
    ("call", "Confirm the survey time", "Dale Okafor", 10, time(9, 50), 0),
    ("email", "Ask for the signed service plan", ("Annual service plan", "Dunmore Packaging"), 11, time(16, 40), 2),
    ("email", "Send the clinic case study", ("Heat pump install", "St. Brendan's Clinic"), 14, time(10, 25), 3),
    ("call", "Book the roof survey", ("Rooftop solar, phase 2", "Calloway Logistics"), 12, time(13, 10), 9),
    ("note", "Introduce the finance team", "Marisol Reyes", 15, time(11), 10),
    ("call", "Talk through charger options", ("EV charging, 6 bays", "The Alder Hotel"), 13, time(9, 20), 12),
]

# Everyday activities, shared out in turn among the deals and then the contacts.
EVERYDAY = [
    ("call", "Went through what they need and roughly when"),
    ("email", "Sent our brochure and two case studies"),
    ("note", "Met on site and took photos of the boiler room"),
    ("call", "Talked about budget and who signs it off"),
    ("email", "Asked for the last 12 months of energy bills"),
    ("note", "Two other suppliers are quoting"),
    ("call", "Booked a site visit"),
    ("email", "Sent the outline quote"),
    ("note", "Access is through the loading bay, before 8 AM"),
    ("call", "Answered questions about the warranty"),
    ("email", "Shared the payback calculation"),
    ("note", "Prefers to pay in three stages"),
    ("call", "Explained how the grant application works"),
    ("email", "Sent the structural report on the roof"),
    ("note", "Electrical panel is close to its limit"),
    ("call", "Checked the installation dates suit them"),
    ("email", "Confirmed the points we agreed on the call"),
    ("note", "Decision is made by the owner, not the site team"),
    ("call", "Caught up after their board meeting"),
    ("email", "Sent the maintenance options"),
    ("note", "Noise limits apply after 9 PM"),
    ("call", "Talked through the finance choices"),
    ("email", "Sent references from similar customers"),
]


def at(now: datetime, days_ago: int, clock: time) -> datetime:
    """A moment some days ago, and never later than now."""
    return min(datetime.combine(now.date() - timedelta(days=days_ago), clock, now.tzinfo), now)


def older_sales(today: date) -> list[Sale]:
    """The closed deals that aren't on the board: wins spread through each past month, and losses 17 days apart."""
    won = []
    for back, sales in enumerate(OLDER_WON, start=1):
        month = today.year * 12 + today.month - 1 - back
        days = [date(month // 12, month % 12 + 1, 5 + 7 * place) for place in range(len(sales))]
        won += [Sale("won", *sale, closes=(day - today).days) for sale, day in zip(sales, days)]
    lost = [
        Sale("lost", name, organization, value, -35 - 17 * place, reached)
        for place, (reached, name, organization, value) in enumerate(OLDER_LOST)
    ]
    return won + lost


def history(sale: Sale, place: int, now: datetime) -> list[tuple[Stage, datetime]]:
    """Each stage the deal has been in and when it got there, starting with when it was added."""
    furthest = sale.reached or (sale.stage if sale.stage in OPEN_STAGES else "negotiation")
    path = OPEN_STAGES[: OPEN_STAGES.index(furthest) + 1]
    if sale.stage not in OPEN_STAGES:
        path = [*path, sale.stage]
    usual_days = 14 + place * 7 % 30 if sale.stage in OPEN_STAGES else -sale.closes
    days, clock = sale.moved or (usual_days, time(9 + place % 8, place * 7 % 60))
    gap = 10 + place % 5
    return [(stage, at(now, days + gap * back, clock)) for back, stage in zip(reversed(range(len(path))), path)]


def organization_rows(now: datetime) -> list[dict]:
    return [
        {
            "id": id,
            "name": name,
            "industry": industry,
            "website": website,
            "notes": notes,
            "created_at": at(now, 480, time(9)),
        }
        for id, (name, industry, website, notes, *_) in enumerate(ORGANIZATIONS, start=1)
    ]


def contact_rows(now: datetime) -> list[dict]:
    """Two contacts for each organization. Everyone is a lead until `fill` has looked at their deals."""
    rows = []
    for organization_id, (_, _, website, _, *people) in enumerate(ORGANIZATIONS, start=1):
        for name, job_title in (people[:2], people[2:]):
            id = len(rows) + 1
            address = name.removeprefix("Dr. ").lower().replace(" ", ".")
            rows.append({
                "id": id,
                "name": name,
                "job_title": job_title,
                "email": website and f"{address}@{website}",
                "phone": None if id % 9 == 0 else f"(503) 555-01{id:02}",
                "status": "lead",
                "organization_id": organization_id,
                "created_at": at(now, 470, time(9)),
            })  # fmt: skip
    return rows


def deal_rows(now: datetime, people: list[dict]) -> tuple[list[dict], list[dict]]:
    """The deals and their stage changes. An organization's contacts take turns at being the main one."""
    organization_ids = {name: id for id, (name, *_) in enumerate(ORGANIZATIONS, start=1)}
    in_stage, with_organization = Counter(), Counter()
    rows, changes = [], []
    for place, sale in enumerate([*BOARD, *older_sales(now.date())]):
        steps = history(sale, place, now)
        closes = now.date() + timedelta(days=sale.closes)
        is_open = sale.stage in OPEN_STAGES
        organization_id = organization_ids[sale.organization]
        contact = people[2 * (organization_id - 1) + with_organization[organization_id] % 2]
        rows.append({
            "id": place + 1,
            "name": sale.name,
            "organization_id": organization_id,
            "contact_id": contact["id"],
            "stage": sale.stage,
            "value": sale.value,
            "probability": PROBABILITY[sale.stage] if sale.probability is None else sale.probability,
            "expected_close_on": closes if is_open else closes + timedelta(days=place % 5 * 4 - 6),
            "closed_on": None if is_open else closes,
            "position": in_stage[sale.stage],
            "created_at": steps[0][1],
        })  # fmt: skip
        changes += [
            {"deal_id": place + 1, "from_stage": before, "to_stage": after, "changed_at": moment}
            for (before, _), (after, moment) in pairwise(steps)
        ]
        in_stage[sale.stage] += 1
        with_organization[organization_id] += 1
    return rows, changes


def set_statuses(people: list[dict], sales: list[dict]) -> None:
    """Someone who has bought is a customer, and someone with a deal under way is qualified."""
    bought = {sale["contact_id"] for sale in sales if sale["stage"] == "won"}
    under_way = {sale["contact_id"] for sale in sales if sale["stage"] in ("qualified", "proposal", "negotiation")}
    for person in people:
        person["status"] = (
            "customer" if person["id"] in bought else "qualified" if person["id"] in under_way else "lead"
        )


def activity_rows(now: datetime, people: list[dict], sales: list[dict]) -> list[dict]:
    organization_names = [name for name, *_ in ORGANIZATIONS]
    on_people = [{"contact_id": person["id"], "deal_id": None} for person in people]
    on_deals = [{"contact_id": None, "deal_id": sale["id"]} for sale in sales]
    links = {person["name"]: link for person, link in zip(people, on_people)}
    links |= {
        (sale["name"], organization_names[sale["organization_id"] - 1]): link for sale, link in zip(sales, on_deals)
    }
    recent = [
        {
            "type": type,
            "description": description,
            "happened_at": at(now, days_ago, clock),
            "follow_up_on": None if due is None else now.date() + timedelta(days=due),
            "done": False,
            **links[about],
        }
        for type, description, about, days_ago, clock, due in RECENT
    ]
    moments = [sale["created_at"] + timedelta(days=2) for sale in sales]
    moments += [at(now, 16 + place * 11 % 200, time(14, place)) for place in range(35)]
    everyday = [
        everyday_activity(place, moment, link)
        for place, (moment, link) in enumerate(zip(moments, on_deals + on_people[:35], strict=True))
    ]
    return recent + everyday


def everyday_activity(place: int, moment: datetime, link: dict) -> dict:
    """One in four had a follow-up, which has been done."""
    type, description = EVERYDAY[place % len(EVERYDAY)]
    followed_up = place % 4 == 0
    return {
        "type": type,
        "description": description,
        "happened_at": moment,
        "follow_up_on": moment.date() + timedelta(days=5) if followed_up else None,
        "done": followed_up,
        **link,
    }


def fill(connection: Connection, now: datetime) -> None:
    people = contact_rows(now)
    sales, changes = deal_rows(now, people)
    set_statuses(people, sales)
    connection.execute(insert(organizations), organization_rows(now))
    connection.execute(insert(contacts), people)
    connection.execute(insert(deals), sales)
    connection.execute(insert(stage_changes), changes)
    connection.execute(insert(activities), activity_rows(now, people, sales))


def move_id_counters(connection: Connection) -> None:
    """The sample data gives its own ids, which Postgres's counters don't see. SQLite counts from the highest id."""
    if connection.dialect.name != "postgresql":
        return
    for table in RECORDS:
        counter = func.pg_get_serial_sequence(table.name, "id")
        highest_id = select(func.max(table.c.id)).scalar_subquery()
        connection.execute(select(func.setval(counter, highest_id)))


def prepare(engine: Engine, now: datetime) -> bool:
    """In one save, brings the tables up to date and fills a database that had none. Returns whether it filled."""
    with engine.execution_options(saving=True).begin() as connection:
        is_new = not inspect(connection).get_table_names()
        migrate(connection)
        if is_new:
            fill(connection, now)
            move_id_counters(connection)
        return is_new


def reset(engine: Engine, now: datetime) -> None:
    """Replaces all the records with the sample data."""
    with engine.execution_options(saving=True).begin() as connection:
        migrate(connection)
        for table in RECORDS:
            connection.execute(delete(table))
        fill(connection, now)


def command(environ: Mapping[str, str], now: datetime) -> str:
    """Resets the local copy. Given the shared database, it only fills a new one, and deletes nothing."""
    if url := environ.get("DATABASE_URL"):
        filled = prepare(open_postgres(url), now)
        return (
            "The new database has the sample data."
            if filled
            else "The database has its tables, so nothing was changed."
        )
    reset(open_engine(database_path()), now)
    return "The data is back to the sample data."


if __name__ == "__main__":
    print(command(os.environ, current_time()))
