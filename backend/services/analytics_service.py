from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from models.chat import Chat, Message
from models.document import Document
from models.quiz import Quiz
from models.user import User
from schemas.analytics import DashboardAnalytics


class AnalyticsService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def dashboard(self) -> DashboardAnalytics:
        active = self.db.execute(
            select(User.name, User.email, func.count(Message.id).label("questions"))
            .join(Chat, Chat.user_id == User.id, isouter=True)
            .join(Message, (Message.chat_id == Chat.id) & (Message.role == "user"), isouter=True)
            .group_by(User.id)
            .order_by(desc("questions"))
            .limit(5)
        ).all()
        return DashboardAnalytics(
            total_users=self.db.scalar(select(func.count(User.id))) or 0,
            total_documents=self.db.scalar(select(func.count(Document.id))) or 0,
            total_questions_asked=self.db.scalar(select(func.count(Message.id)).where(Message.role == "user")) or 0,
            total_quizzes=self.db.scalar(select(func.count(Quiz.id))) or 0,
            most_active_users=[{"name": row.name, "email": row.email, "questions": row.questions} for row in active],
        )
