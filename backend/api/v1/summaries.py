from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from core.database import get_db
from models.user import User
from schemas.summary import SummaryRead
from services.summary_service import SummaryService

router = APIRouter()


@router.post("/{document_id}", response_model=SummaryRead, status_code=201)
def generate_summary(document_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return SummaryService(db).generate(user, document_id)


@router.get("", response_model=list[SummaryRead])
def list_summaries(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return SummaryService(db).list(user)


@router.delete("/{summary_id}", status_code=204)
def delete_summary(summary_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    SummaryService(db).delete(user, summary_id)
