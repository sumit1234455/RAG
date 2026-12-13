import shutil
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from langchain_core.documents import Document as LangDocument
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.config import settings
from models.document import DocumentChunk
from models.user import User
from rag.loaders import chunk_pages, extract_text
from rag.vector_store import VectorStore
from repositories.document_repository import DocumentRepository

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}


class DocumentService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = DocumentRepository(db)

    def upload_and_index(self, user: User, file: UploadFile):
        suffix = Path(file.filename or "").suffix.lower()
        if suffix not in ALLOWED_EXTENSIONS:
            raise HTTPException(status_code=400, detail="Only PDF, DOCX, and TXT files are supported")
        max_bytes = settings.max_upload_mb * 1024 * 1024
        user_dir = settings.upload_dir / str(user.id)
        user_dir.mkdir(parents=True, exist_ok=True)
        safe_name = f"{uuid.uuid4().hex}{suffix}"
        storage_path = user_dir / safe_name
        with storage_path.open("wb") as dest:
            shutil.copyfileobj(file.file, dest)
        if storage_path.stat().st_size > max_bytes:
            storage_path.unlink(missing_ok=True)
            raise HTTPException(status_code=413, detail=f"File exceeds {settings.max_upload_mb} MB")

        doc = self.repo.create(user.id, file.filename or safe_name, file.content_type or "application/octet-stream", str(storage_path))
        try:
            pages = extract_text(storage_path, doc.content_type)
            chunks = chunk_pages(pages)
            if not chunks:
                raise ValueError("No readable text found in document")
            db_chunks: list[DocumentChunk] = []
            vector_docs: list[LangDocument] = []
            for idx, (content, page) in enumerate(chunks):
                faiss_id = f"{doc.id}:{idx}"
                db_chunk = DocumentChunk(
                    document_id=doc.id,
                    user_id=user.id,
                    chunk_index=idx,
                    content=content,
                    page_number=page,
                    faiss_id=faiss_id,
                )
                db_chunks.append(db_chunk)
                vector_docs.append(
                    LangDocument(
                        page_content=content,
                        metadata={"document_id": doc.id, "filename": doc.filename, "chunk_index": idx, "page_number": page, "faiss_id": faiss_id},
                    )
                )
            self.repo.replace_chunks(doc, db_chunks)
            VectorStore(user.id).add_documents(vector_docs)
            self.repo.set_status(doc, "ready")
        except Exception as exc:
            self.repo.set_status(doc, "failed", str(exc))
            raise HTTPException(status_code=422, detail=f"Could not process document: {exc}") from exc
        return doc

    def list_documents(self, user: User):
        return self.repo.list_for_user(user.id)

    def delete_document(self, user: User, document_id: int) -> None:
        doc = self.repo.get_for_user(user.id, document_id)
        if doc is None:
            raise HTTPException(status_code=404, detail="Document not found")
        Path(doc.storage_path).unlink(missing_ok=True)
        self.repo.delete(doc)
        remaining_chunks = self.db.scalars(select(DocumentChunk).where(DocumentChunk.user_id == user.id)).all()
        vector_docs = [
            LangDocument(
                page_content=chunk.content,
                metadata={
                    "document_id": chunk.document_id,
                    "filename": chunk.document.filename,
                    "chunk_index": chunk.chunk_index,
                    "page_number": chunk.page_number,
                    "faiss_id": chunk.faiss_id,
                },
            )
            for chunk in remaining_chunks
        ]
        VectorStore(user.id).rebuild(vector_docs)
