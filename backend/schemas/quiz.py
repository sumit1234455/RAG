from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class QuizGenerateRequest(BaseModel):
    document_id: int | None = None
    document_ids: list[int] | None = None
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    question_count: int = Field(default=8, ge=3, le=25)


class QuizQuestion(BaseModel):
    type: Literal["mcq", "true_false", "short_answer"]
    question: str
    options: list[str] = []
    correct_answer: str
    explanation: str


class QuizRead(BaseModel):
    id: int
    document_id: int | None
    difficulty: str
    questions: list[QuizQuestion]
    created_at: datetime


class QuizEvaluateRequest(BaseModel):
    answers: dict[str, str]


class QuizEvaluateResponse(BaseModel):
    score: int
    total: int
    feedback: list[dict[str, str | bool]]
