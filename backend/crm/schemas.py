"""What the API accepts and returns."""

from datetime import UTC, date, datetime
from typing import Annotated, Literal, Self

from pydantic import AwareDatetime, BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints, model_validator

from backend.crm.stages import Stage

Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]

RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
OptionalText = Annotated[
    str | None, BeforeValidator(lambda text: text.strip() or None if isinstance(text, str) else text)
]
Dollars = Annotated[int, Field(strict=True, ge=0, le=1_000_000_000)]
Percentage = Annotated[int, Field(strict=True, ge=0, le=100)]

# What the search looks for: at least two characters, not counting the spaces around them.
SearchText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2)]

# What Postgres holds in an integer column, which is less than SQLite does.
Id = Annotated[int, Field(ge=-(2**31), le=2**31 - 1)]

# A day short of the first and last dates there are, so that every time has a date in UTC.
EARLIEST, LATEST = datetime(1, 1, 2, tzinfo=UTC), datetime(9999, 12, 30, tzinfo=UTC)
HappenedAt = Annotated[AwareDatetime, Field(ge=EARLIEST, le=LATEST)]


# An edit changes only the fields it's sent, so the defaults of the Edit shapes are never saved.


class OrganizationEdit(BaseModel):
    name: RequiredText = ""
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class NewOrganization(OrganizationEdit):
    name: RequiredText


class ContactEdit(BaseModel):
    name: RequiredText = ""
    email: OptionalText = None
    phone: OptionalText = None
    job_title: OptionalText = None
    status: Status = "lead"
    organization_id: Id | None = None


class NewContact(ContactEdit):
    name: RequiredText


class DealEdit(BaseModel):
    name: RequiredText = ""
    organization_id: Id | None = None
    contact_id: Id | None = None
    stage: Stage = "new"
    value: Dollars = 0
    probability: Percentage = 0
    expected_close_on: date | None = None
    closed_on: date | None = None


class NewDeal(DealEdit):
    """Without a probability or closing date, the deal gets its stage's."""

    name: RequiredText
    value: Dollars


class Move(BaseModel):
    """`before_id` is the card to sit above, or null for the end of the column."""

    stage: Stage
    before_id: int | None


class ActivityEdit(BaseModel):
    type: ActivityType = "note"
    description: RequiredText = ""
    happened_at: HappenedAt = EARLIEST
    follow_up_on: date | None = None
    done: bool = False


class NewActivity(ActivityEdit):
    """Without a time, it happened now."""

    type: ActivityType
    description: RequiredText
    contact_id: Id | None = None
    deal_id: Id | None = None

    @model_validator(mode="after")
    def belongs_to_one(self) -> Self:
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("An activity belongs to one contact or one deal.")
        return self


class Record(BaseModel):
    """Who added a record and who last changed it: their display name or email, or None for the sample data."""

    added_by_name: str | None
    changed_by_name: str | None


class OrganizationRow(Record):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    deal_count: int
    open_deal_count: int


class ContactRow(Record):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: Status
    organization_id: int | None
    organization_name: str | None
    deal_count: int
    activity_count: int


class DealRow(Record):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value: int
    probability: int
    expected_close_on: date | None
    closed_on: date | None
    position: int
    activity_count: int
    stage_change_count: int


class OrganizationDetail(OrganizationRow):
    contacts: list[ContactRow]
    deals: list[DealRow]


class ContactDetail(ContactRow):
    deals: list[DealRow]


class Linked(BaseModel):
    id: int
    name: str


class TimelineEntry(BaseModel):
    """An activity, or a change of stage, which has stages in place of a type and description."""

    kind: Literal["activity", "stage_change"]
    id: int
    moment: AwareDatetime
    type: ActivityType | None = None
    description: str | None = None
    follow_up_on: date | None = None
    done: bool | None = None
    from_stage: Stage | None = None
    to_stage: Stage | None = None
    contact: Linked | None = None
    deal: Linked | None = None
    added_by_name: str | None = None
    changed_by_name: str | None = None


class SearchResult(BaseModel):
    """The detail is an organization's industry, or a contact's or a deal's organization."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    detail: str | None


class SearchGroup(BaseModel):
    """The first matches of one kind, and how many matches there are."""

    results: list[SearchResult]
    total: int


class SearchResults(BaseModel):
    organizations: SearchGroup
    contacts: SearchGroup
    deals: SearchGroup


class Headline(BaseModel):
    won_revenue: int
    won_deals: int
    open_value: int
    expected_revenue: int


class Month(BaseModel):
    month: str
    revenue: int
    deals: int


class PipelineStage(BaseModel):
    stage: Stage
    deals: int
    value: int
    expected_revenue: int


class FunnelStage(BaseModel):
    """`moved_on` is the share of the value that reached the next stage."""

    stage: Stage
    value: int
    moved_on: int | None


class FollowUp(BaseModel):
    id: int
    type: ActivityType
    description: str
    follow_up_on: date
    contact: Linked | None
    deal: Linked | None
    organization_name: str | None


class Dashboard(BaseModel):
    headline: Headline
    months: list[Month]
    pipeline: list[PipelineStage]
    funnel: list[FunnelStage]
    follow_ups: list[FollowUp]
    recent: list[TimelineEntry]
