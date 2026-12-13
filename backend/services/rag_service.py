import json

from fastapi import HTTPException
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy.orm import Session

from models.user import User
from rag.providers import get_chat_model
from rag.vector_store import VectorStore
from repositories.chat_repository import ChatRepository
from schemas.chat import AskRequest, AskResponse
from schemas.document import SourceCitation

ANSWER_SYSTEM_PROMPT = """You are a study assistant that answers only from retrieved study material.
Rules:
1. Use only the context supplied by the system.
2. If the context does not contain the answer, say: "I could not find that in the uploaded material."
3. Never invent facts, page numbers, titles, or citations.
4. Keep the answer clear and educational."""


class RagService:
    def __init__(self, db: Session) -> None:
        self.chats = ChatRepository(db)

    def ask(self, user: User, payload: AskRequest) -> AskResponse:
        docs = VectorStore(user.id).search(payload.question, k=6, document_ids=payload.document_ids)
        if not docs:
            answer = "I could not find that in the uploaded material."
            citations: list[SourceCitation] = []
        else:
            context = "\n\n".join(
                f"[source {i + 1}] document={doc.metadata['filename']} page={doc.metadata.get('page_number')}\n{doc.page_content}"
                for i, doc in enumerate(docs)
            )
            try:
                llm = get_chat_model()
                response = llm.invoke([SystemMessage(content=ANSWER_SYSTEM_PROMPT), HumanMessage(content=f"Context:\n{context}\n\nQuestion: {payload.question}")])
                answer = str(response.content)
            except Exception:
                answer = "Gemini is rate limited right now, so here is the most relevant passage I found in your uploaded material: " + docs[0].page_content
            citations = [
                SourceCitation(
                    document_id=int(doc.metadata["document_id"]),
                    filename=str(doc.metadata["filename"]),
                    chunk_id=int(str(doc.metadata["faiss_id"]).split(":")[-1]),
                    page_number=doc.metadata.get("page_number"),
                    excerpt=doc.page_content[:320],
                )
                for doc in docs
            ]

        chat = self.chats.get_for_user(user.id, payload.chat_id) if payload.chat_id else self.chats.create(user.id, payload.question[:80])
        if chat is None:
            raise HTTPException(status_code=404, detail="Chat not found")
        self.chats.add_message(chat.id, "user", payload.question)
        self.chats.add_message(chat.id, "assistant", answer, citations)
        return AskResponse(chat_id=chat.id, answer=answer, citations=citations)

    def messages_for_chat(self, user: User, chat_id: int):
        chat = self.chats.get_for_user(user.id, chat_id)
        if chat is None:
            raise HTTPException(status_code=404, detail="Chat not found")
        out = []
        for msg in self.chats.messages(chat_id):
            out.append(
                {
                    "id": msg.id,
                    "role": msg.role,
                    "content": msg.content,
                    "timestamp": msg.timestamp,
                    "citations": [SourceCitation(**item) for item in json.loads(msg.citations_json or "[]")],
                }
            )
        return out
