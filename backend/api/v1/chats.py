from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from core.database import get_db
from models.user import User
from repositories.chat_repository import ChatRepository
from schemas.chat import AskRequest, AskResponse, ChatCreate, ChatRead, MessageRead
from services.export_service import ExportService
from services.rag_service import RagService

router = APIRouter()


@router.post("", response_model=ChatRead, status_code=201)
def create_chat(payload: ChatCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ChatRepository(db).create(user.id, payload.title)


@router.get("", response_model=list[ChatRead])
def list_chats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    repo = ChatRepository(db)
    chats = repo.list_for_user(user.id)
    return [
        ChatRead(
            id=chat.id,
            title=chat.title,
            created_at=chat.created_at,
            message_count=len(chat.messages),
            last_message=chat.messages[-1].content if chat.messages else None,
        )
        for chat in chats
    ]


@router.get("/{chat_id}/messages", response_model=list[MessageRead])
def get_messages(chat_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return RagService(db).messages_for_chat(user, chat_id)


@router.post("/ask", response_model=AskResponse)
def ask(payload: AskRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> AskResponse:
    return RagService(db).ask(user, payload)


@router.post("/ask/stream")
def ask_stream(payload: AskRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = RagService(db).ask(user, payload)

    def event_stream():
        for token in result.answer.split():
            yield f"data: {token} \n\n"
        yield f"event: citations\ndata: {result.model_dump_json()}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@router.get("/{chat_id}/export")
def export_chat(chat_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ExportService(db).chat_pdf(user, chat_id)


@router.delete("/{chat_id}", status_code=204)
def delete_chat(chat_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    repo = ChatRepository(db)
    chat = repo.get_for_user(user.id, chat_id)
    if chat is not None:
        repo.delete(chat)
