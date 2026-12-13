from datetime import datetime

from pydantic import BaseModel


class DocumentRead(BaseModel):
    id: int
    filename: str
    content_type: str
    status: str
    upload_date: datetime

    model_config = {"from_attributes": True}


class SourceCitation(BaseModel):
    document_id: int
    filename: str
    chunk_id: int
    page_number: int | None = None
    excerpt: str
