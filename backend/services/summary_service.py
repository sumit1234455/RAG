import json

from fastapi import HTTPException
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.document import Document, DocumentChunk
from models.summary import Summary
from models.user import User
from rag.providers import get_chat_model, parse_json_response
from schemas.summary import SummaryRead

SUMMARY_PROMPT = """Return strict JSON with keys: short_summary, detailed_summary, key_concepts, important_definitions, study_notes.
Use only the supplied document text. important_definitions must be an array of objects with term and definition."""


class SummaryService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def generate(self, user: User, document_id: int) -> SummaryRead:
        doc = self.db.scalar(select(Document).where(Document.id == document_id, Document.user_id == user.id))
        if doc is None:
            raise HTTPException(status_code=404, detail="Document not found")
        chunks = list(self.db.scalars(select(DocumentChunk).where(DocumentChunk.document_id == document_id).limit(20)))
        text = "\n\n".join(chunk.content for chunk in chunks)[:18000]
        try:
            response = get_chat_model().invoke([SystemMessage(content=SUMMARY_PROMPT), HumanMessage(content=text)])
            data = parse_json_response(str(response.content))
        except Exception:
            data = self._fallback_summary(text)
        summary = Summary(
            user_id=user.id,
            document_id=document_id,
            short_summary=data["short_summary"],
            detailed_summary=data["detailed_summary"],
            key_concepts_json=json.dumps(data.get("key_concepts", [])),
            definitions_json=json.dumps(data.get("important_definitions", [])),
            study_notes=data["study_notes"],
        )
        self.db.add(summary)
        self.db.commit()
        self.db.refresh(summary)
        return self._read(summary)

    def list(self, user: User) -> list[SummaryRead]:
        rows = self.db.scalars(select(Summary).where(Summary.user_id == user.id).order_by(Summary.created_at.desc()))
        return [self._read(row) for row in rows]

    def delete(self, user: User, summary_id: int) -> None:
        summary = self.db.scalar(select(Summary).where(Summary.id == summary_id, Summary.user_id == user.id))
        if summary is not None:
            self.db.delete(summary)
            self.db.commit()

    def _read(self, row: Summary) -> SummaryRead:
        return SummaryRead(
            id=row.id,
            document_id=row.document_id,
            short_summary=row.short_summary,
            detailed_summary=row.detailed_summary,
            key_concepts=json.loads(row.key_concepts_json),
            important_definitions=json.loads(row.definitions_json),
            study_notes=row.study_notes,
            created_at=row.created_at,
        )

    def _fallback_summary(self, text: str) -> dict:
        sentences = [part.strip() for part in text.replace("\n", " ").split(".") if part.strip()]
        words = [word.strip(",:;()[]").lower() for word in text.split()]
        concepts = []
        for word in words:
            if len(word) > 6 and word.isalpha() and word not in concepts:
                concepts.append(word)
            if len(concepts) == 8:
                break
        short = sentences[0] + "." if sentences else "No readable text found."
        notes = "\n".join(f"- {sentence}." for sentence in sentences[:8])
        return {
            "short_summary": short,
            "detailed_summary": " ".join(sentences[:8]) or short,
            "key_concepts": concepts or ["uploaded material"],
            "important_definitions": [],
            "study_notes": notes or f"- {short}",
        }
