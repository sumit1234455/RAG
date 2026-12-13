from datetime import datetime

from pydantic import BaseModel


class SummaryRead(BaseModel):
    id: int
    document_id: int
    short_summary: str
    detailed_summary: str
    key_concepts: list[str]
    important_definitions: list[dict[str, str]]
    study_notes: str
    created_at: datetime
