from pydantic import BaseModel
from typing import Optional
from models import UserRole, CardStatus, LogName, LogStatus, LogCategory
import uuid
import datetime


class CreateCategoryData(BaseModel):
    name: str

class CreateCategoryResult(BaseModel):
    id: uuid.UUID

class EditCategoryData(BaseModel):
    id: uuid.UUID
    name: str

class DeleteCategoryData(BaseModel):
    id: uuid.UUID

class GetUsersData(BaseModel):
    created_from: Optional[datetime.datetime]
    created_to: Optional[datetime.datetime]
    query: Optional[str]
    role: Optional[UserRole]
    limit: int
    offset: int

class GetUsersResult(BaseModel):
    id: uuid.UUID
    first_name: str
    last_name: str
    patronymic: Optional[str]
    email: str
    role: UserRole
    email_verified: bool
    avatar: Optional[str]
    created_at: datetime.datetime

class GetUsersResultWithCount(BaseModel):
    count: int
    result: list[GetUsersResult]

class UpdateUserData(BaseModel):
    id: uuid.UUID
    role: UserRole

class UpdateUsersData(BaseModel):
    update_info: list[UpdateUserData]

class DeleteUserData(BaseModel):
    id: uuid.UUID

class DeleteUsersData(BaseModel):
    ids: list[uuid.UUID]

class UpdateCardData(BaseModel):
    id: uuid.UUID
    title: Optional[str]
    category_id: Optional[uuid.UUID]
    status: Optional[CardStatus]

class GetEventLogsData(BaseModel):
    created_from: Optional[datetime.datetime]
    created_to: Optional[datetime.datetime]
    name: Optional[LogName]
    status: Optional[LogStatus]
    category: Optional[LogCategory]
    query: Optional[str] = None
    event_id: Optional[uuid.UUID] = None
    correlation_id: Optional[uuid.UUID] = None
    entity_type: Optional[str] = None
    entity_id: Optional[uuid.UUID] = None
    limit: int
    offset: int

class EventUserInfo(GetUsersResult):
    pass

class GetEventLogsResult(BaseModel):
    id: uuid.UUID
    user: EventUserInfo
    name: LogName
    status: LogStatus
    category: LogCategory
    created_at: datetime.datetime
    correlation_id: Optional[uuid.UUID] = None
    parent_event_id: Optional[uuid.UUID] = None
    entity_type: Optional[str] = None
    entity_id: Optional[uuid.UUID] = None
    payload: Optional[dict] = None

class GetEventLogsResultWithCount(BaseModel):
    count: int
    result: list[GetEventLogsResult]

class InviteUserData(BaseModel):
    email: str
    role: UserRole

class GetInvitesData(BaseModel):
    created_from: Optional[datetime.datetime]
    created_to: Optional[datetime.datetime]
    email: Optional[str]
    role: Optional[UserRole]
    limit: int
    offset: int

class GetInvitesResult(BaseModel):
    created_at: datetime.datetime
    email: str
    role: UserRole

class GetInvitesResultWithCount(BaseModel):
    count: int
    result: list[GetInvitesResult]

class RevokeInviteData(BaseModel):
    email: str