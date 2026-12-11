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

class CardFilterData(BaseModel):
    created_from: Optional[datetime.datetime] = None
    created_to: Optional[datetime.datetime] = None
    title: Optional[str] = None
    author_ids: Optional[list[uuid.UUID]] = None
    statuses: Optional[list[CardStatus]] = None
    categories: Optional[list[uuid.UUID]] = None
    visibilities: Optional[list[CardVisibility]] = None

class CardGetData(CardFilterData):
    limit: int
    offset: int

class CardExportData(BaseModel):
    id: uuid.UUID

class CardExportMultipleData(CardFilterData):
    ids: Optional[list[uuid.UUID]] = None
    excluded_ids: Optional[list[uuid.UUID]] = None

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

class CardImportPreviewItem(BaseModel):
    file_name: str
    file_index: int
    slide_index: int
    title: str
    industry: str
    pilot_stream: str
    results: list[ResultInfo]
    activities: list[str]
    photo: Optional[str]

class CardImportSelectionItem(BaseModel):
    file_index: int
    slide_index: int
    category_id: Optional[uuid.UUID] = None
    visibility: Optional[CardVisibility] = None

class CardImportFileError(BaseModel):
    file_name: str
    msg: str

class CardImportPreviewResult(BaseModel):
    items: list[CardImportPreviewItem]
    errors: list[CardImportFileError]

class CardImportMultipleResult(BaseModel):
    ids: list[uuid.UUID]
    count: int
    errors: list[CardImportFileError]

class GetCategoryData(BaseModel):
    limit: int
    offset: int