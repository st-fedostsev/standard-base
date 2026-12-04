from sqlmodel import Field, Session, SQLModel, Relationship, Column, Enum
from sqlmodel import LargeBinary
from sqlmodel import Session
import uuid
import enum
from .guid import GUID
import datetime

class LogName(str, enum.Enum):
    card_created = 'card_created'

class LogStatus(str, enum.Enum):
    unknown = 'unknown'
    successful = 'successful'
    failed = 'failed'

class LogCategory(str, enum.Enum):
    cards = 'cards'

class LogEvent(SQLModel, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, sa_column=Column(GUID, primary_key=True))
    user_id: uuid.UUID = Field(sa_column=Column(GUID))
    name: LogName = Field(sa_column=Column(Enum(LogName)))
    status: LogStatus = Field(sa_column=Column(Enum(LogStatus)))
    category: LogCategory = Field(sa_column=Column(Enum(LogCategory)))
    created_at: datetime.datetime = Field()

    @staticmethod
    async def create_log_event(
        session: Session, 
        user_id: uuid.UUID, 
        name: LogName,
        status: LogStatus,
        category: LogCategory
    ):
        log_event = LogEvent(
            user_id=user_id,
            name=name,
            status=status,
            category=category,
            created_at=datetime.datetime.now(datetime.timezone.utc)
        )
        session.add(log_event)
        session.commit()