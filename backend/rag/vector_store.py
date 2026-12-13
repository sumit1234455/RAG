from pathlib import Path

from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document as LangDocument

from core.config import settings
from rag.providers import get_embeddings


def _user_index_path(user_id: int) -> Path:
    path = settings.vector_dir / f"user_{user_id}"
    path.mkdir(parents=True, exist_ok=True)
    return path


class VectorStore:
    def __init__(self, user_id: int) -> None:
        self.user_id = user_id
        self.path = _user_index_path(user_id)
        self.embeddings = get_embeddings()

    def exists(self) -> bool:
        return (self.path / "index.faiss").exists()

    def load(self) -> FAISS | None:
        if not self.exists():
            return None
        return FAISS.load_local(str(self.path), self.embeddings, allow_dangerous_deserialization=True)

    def add_documents(self, docs: list[LangDocument]) -> None:
        existing = self.load()
        if existing is None:
            store = FAISS.from_documents(docs, self.embeddings)
        else:
            existing.add_documents(docs)
            store = existing
        store.save_local(str(self.path))

    def rebuild(self, docs: list[LangDocument]) -> None:
        for file in self.path.glob("*"):
            file.unlink()
        if docs:
            FAISS.from_documents(docs, self.embeddings).save_local(str(self.path))

    def search(self, query: str, k: int = 6, document_ids: list[int] | None = None) -> list[LangDocument]:
        store = self.load()
        if store is None:
            return []
        docs = store.similarity_search(query, k=max(k * 3, k))
        if document_ids:
            allowed = set(document_ids)
            docs = [doc for doc in docs if int(doc.metadata["document_id"]) in allowed]
        return docs[:k]
