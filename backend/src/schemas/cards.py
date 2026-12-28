from pydantic import BaseModel
from typing import Optional
import uuid
from models import CardStatus, CardVisibility
import datetime


class ResultInfo(BaseModel):
    title: str
    before: float
    after: float
    is_positive: bool

class AuthorInfo(BaseModel):
    id: uuid.UUID
    first_name: str
    last_name: str
    patronymic: Optional[str]

class CategoryInfo(BaseModel):
    id: uuid.UUID
    name: str

class CardCreateData(BaseModel):
    title: str
    industry: str
    pilot_stream: str
    results: list[ResultInfo]
    activities: list[str]
    category_id: uuid.UUID
    #status: CardStatus
    visibility: CardVisibility

class CardGetData(BaseModel):
    created_from: Optional[datetime.datetime]
    created_to: Optional[datetime.datetime]
    title: Optional[str]
    author_ids: Optional[list[uuid.UUID]]
    statuses: Optional[list[CardStatus]]
    categories: Optional[list[uuid.UUID]]
    visibilities: Optional[list[CardVisibility]] = None
    limit: int
    offset: int

class CardExportData(BaseModel):
    id: uuid.UUID

class CardExportMultipleData(BaseModel):
    ids: list[uuid.UUID]

class CardGetResult(BaseModel):
    id: uuid.UUID
    title: str
    industry: str
    pilot_stream: str
    results: list[ResultInfo]
    activities: list[str]
    photo: Optional[str]
    category: CategoryInfo
    author: AuthorInfo
    status: CardStatus
    visibility: CardVisibility
    created_at: datetime.datetime

class CardGetResultWithCount(BaseModel):
    count: int
    result: list[CardGetResult]

class CardImportResult(BaseModel):
    id: uuid.UUID

class GetCategoryData(BaseModel):
    limit: int
    offset: int

class CardAnalyticsData(BaseModel):
    created_from: Optional[datetime.datetime] = None
    created_to: Optional[datetime.datetime] = None

class AnalyticsMetrics(BaseModel):
    total_results: int
    improved_results: int
    average_growth: float

class AnalyticsCategory(BaseModel):
    id: uuid.UUID
    name: str
    count: int

class AnalyticsNameCount(BaseModel):
    name: str
    count: int

class AnalyticsAuthor(BaseModel):
    id: uuid.UUID
    name: str
    count: int

class AnalyticsMonth(BaseModel):
    month: str
    count: int

class AnalyticsTopCard(BaseModel):
    id: uuid.UUID
    title: str
    category: Optional[str]
    author: str
    result_title: str
    before: float
    after: float
    effect_percent: float

class CardAnalyticsResult(BaseModel):
    total_cards: int
    metrics: AnalyticsMetrics
    categories: list[AnalyticsCategory]
    industries: list[AnalyticsNameCount]
    months: list[AnalyticsMonth]
    authors: list[AnalyticsAuthor]
    top_cards: list[AnalyticsTopCard]