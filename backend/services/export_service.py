import io
import json

from fastapi import HTTPException
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.chat import Chat, Message
from models.quiz import Quiz
from models.user import User


class ExportService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def chat_pdf(self, user: User, chat_id: int) -> StreamingResponse:
        chat = self.db.scalar(select(Chat).where(Chat.id == chat_id, Chat.user_id == user.id))
        if chat is None:
            raise HTTPException(status_code=404, detail="Chat not found")
        messages = self.db.scalars(select(Message).where(Message.chat_id == chat.id).order_by(Message.timestamp.asc()))
        lines = [f"Chat: {chat.title}", ""]
        for message in messages:
            lines.append(f"{message.role.upper()}: {message.content}")
            lines.append("")
        return self._pdf(lines, f"chat-{chat.id}.pdf")

    def quiz_pdf(self, user: User, quiz_id: int) -> StreamingResponse:
        quiz = self.db.scalar(select(Quiz).where(Quiz.id == quiz_id, Quiz.user_id == user.id))
        if quiz is None:
            raise HTTPException(status_code=404, detail="Quiz not found")
        lines = [f"Quiz #{quiz.id} ({quiz.difficulty})", ""]
        for idx, question in enumerate(json.loads(quiz.questions_json), 1):
            lines.append(f"{idx}. {question['question']}")
            for option in question.get("options", []):
                lines.append(f"   - {option}")
            lines.append(f"Answer: {question['correct_answer']}")
            lines.append("")
        return self._pdf(lines, f"quiz-{quiz.id}.pdf")

    def _pdf(self, lines: list[str], filename: str) -> StreamingResponse:
        buffer = io.BytesIO()
        doc = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter
        y = height - 50
        for line in lines:
            for wrapped in self._wrap(line):
                doc.drawString(50, y, wrapped)
                y -= 16
                if y < 50:
                    doc.showPage()
                    y = height - 50
        doc.save()
        buffer.seek(0)
        return StreamingResponse(buffer, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="{filename}"'})

    def _wrap(self, line: str, width: int = 95) -> list[str]:
        if not line:
            return [""]
        return [line[i : i + width] for i in range(0, len(line), width)]
