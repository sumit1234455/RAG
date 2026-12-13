from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from core.database import get_db
from models.user import User
from schemas.quiz import QuizEvaluateRequest, QuizEvaluateResponse, QuizGenerateRequest, QuizRead
from services.export_service import ExportService
from services.quiz_service import QuizService

router = APIRouter()


@router.post("", response_model=QuizRead, status_code=201)
def generate_quiz(payload: QuizGenerateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return QuizService(db).generate(user, payload)


@router.get("", response_model=list[QuizRead])
def list_quizzes(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return QuizService(db).list(user)


@router.post("/{quiz_id}/evaluate", response_model=QuizEvaluateResponse)
def evaluate_quiz(quiz_id: int, payload: QuizEvaluateRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return QuizService(db).evaluate(user, quiz_id, payload)


@router.get("/{quiz_id}/export")
def export_quiz(quiz_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ExportService(db).quiz_pdf(user, quiz_id)


@router.delete("/{quiz_id}", status_code=204)
def delete_quiz(quiz_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    QuizService(db).delete(user, quiz_id)
