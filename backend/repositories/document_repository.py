from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from models.document import Document, DocumentChunk


class DocumentRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, user_id: int, filename: str, content_type: str, storage_path: str) -> Document:
        doc = Document(user_id=user_id, filename=filename, content_type=content_type, storage_path=storage_path)
        self.db.add(doc)
        self.db.commit()
        self.db.refresh(doc)
        return doc

    def list_for_user(self, user_id: int) -> list[Document]:
        return list(self.db.scalars(select(Document).where(Document.user_id == user_id).order_by(Document.upload_date.desc())))

    def get_for_user(self, user_id: int, document_id: int) -> Document | None:
        return self.db.scalar(select(Document).where(Document.user_id == user_id, Document.id == document_id))

    def set_status(self, document: Document, status: str, error: str | None = None) -> None:
        document.status = status
        document.error_message = error
        self.db.commit()

    def replace_chunks(self, document: Document, chunks: list[DocumentChunk]) -> None:
        self.db.execute(delete(DocumentChunk).where(DocumentChunk.document_id == document.id))
        self.db.add_all(chunks)
        self.db.commit()

    def delete(self, document: Document) -> None:
        self.db.delete(document)
        self.db.commit()
