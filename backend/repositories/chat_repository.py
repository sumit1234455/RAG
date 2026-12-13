import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from models.chat import Chat, Message
from schemas.document import SourceCitation


class ChatRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, user_id: int, title: str = "New chat") -> Chat:
        chat = Chat(user_id=user_id, title=title)
        self.db.add(chat)
        self.db.commit()
        self.db.refresh(chat)
        return chat

    def get_for_user(self, user_id: int, chat_id: int) -> Chat | None:
        return self.db.scalar(select(Chat).where(Chat.user_id == user_id, Chat.id == chat_id))

    def list_for_user(self, user_id: int) -> list[Chat]:
        return list(self.db.scalars(select(Chat).where(Chat.user_id == user_id).order_by(Chat.created_at.desc())))

    def add_message(self, chat_id: int, role: str, content: str, citations: list[SourceCitation] | None = None) -> Message:
        payload = json.dumps([c.model_dump() for c in citations or []])
        msg = Message(chat_id=chat_id, role=role, content=content, citations_json=payload)
        self.db.add(msg)
        self.db.commit()
        self.db.refresh(msg)
        return msg

    def messages(self, chat_id: int) -> list[Message]:
        return list(self.db.scalars(select(Message).where(Message.chat_id == chat_id).order_by(Message.timestamp.asc())))

    def delete(self, chat: Chat) -> None:
        self.db.delete(chat)
        self.db.commit()
