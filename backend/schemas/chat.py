from datetime import datetime

from pydantic import BaseModel, Field

from schemas.document import SourceCitation


class ChatCreate(BaseModel):
    title: str = "New chat"


class ChatRead(BaseModel):
    id: int
    title: str
    created_at: datetime
    last_message: str | None = None
    message_count: int = 0

    model_config = {"from_attributes": True}


class MessageRead(BaseModel):
    id: int
    role: str
    content: str
    timestamp: datetime
    citations: list[SourceCitation] = []


class AskRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)
    chat_id: int | None = None
    document_ids: list[int] | None = None


class AskResponse(BaseModel):
    chat_id: int
    answer: str
    citations: list[SourceCitation]
