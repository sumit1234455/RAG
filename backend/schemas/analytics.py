from pydantic import BaseModel


class DashboardAnalytics(BaseModel):
    total_users: int
    total_documents: int
    total_questions_asked: int
    total_quizzes: int
    most_active_users: list[dict[str, str | int]]
