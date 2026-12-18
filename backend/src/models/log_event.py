from sqlmodel import Field, Session, SQLModel, Relationship, Column, Enum, JSON
from sqlmodel import LargeBinary
from sqlmodel import Session
from typing import Optional
import uuid
import enum
from .guid import GUID
import datetime

class LogName(str, enum.Enum):
    card_created = 'card_created'
    invite_created = 'invite_created'
    invite_accepted = 'invite_accepted'
    invite_revoked = 'invite_revoked'

class LogStatus(str, enum.Enum):
    unknown = 'unknown'
    successful = 'successful'
    failed = 'failed'

class LogCategory(str, enum.Enum):
    cards = 'cards'
    invites = 'invites'

class LogEvent(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, sa_column=Column(GUID, primary_key=True))
    user_id: uuid.UUID = Field(sa_column=Column(GUID))
    name: LogName = Field(sa_column=Column(Enum(LogName)))
    status: LogStatus = Field(sa_column=Column(Enum(LogStatus)))
    category: LogCategory = Field(sa_column=Column(Enum(LogCategory)))
    created_at: datetime.datetime = Field()
    correlation_id: Optional[uuid.UUID] = Field(default=None, sa_column=Column(GUID, nullable=True))
    parent_event_id: Optional[uuid.UUID] = Field(default=None, sa_column=Column(GUID, nullable=True))
    entity_type: Optional[str] = Field(default=None, nullable=True)
    entity_id: Optional[uuid.UUID] = Field(default=None, sa_column=Column(GUID, nullable=True))
    payload: Optional[dict] = Field(default=None, sa_column=Column(JSON, nullable=True))

    @staticmethod
    async def create_log_event(
        session: Session, 
        user_id: uuid.UUID, 
        name: LogName,
        status: LogStatus,
        category: LogCategory,
        correlation_id: Optional[uuid.UUID] = None,
        parent_event_id: Optional[uuid.UUID] = None,
        entity_type: Optional[str] = None,
        entity_id: Optional[uuid.UUID] = None,
        payload: Optional[dict] = None,
    ):
        log_event = LogEvent(
            user_id=user_id,
            name=name,
            status=status,
            category=category,
            created_at=datetime.datetime.now(datetime.timezone.utc),
            correlation_id=correlation_id,
            parent_event_id=parent_event_id,
            entity_type=entity_type,
            entity_id=entity_id,
            payload=payload,
        )
        session.add(log_event)
        session.commit()
        return log_event