from fastapi import APIRouter, Depends, File, Request, UploadFile
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from core.database import get_db
from core.rate_limit import limiter
from models.user import User
from schemas.document import DocumentRead
from services.document_service import DocumentService

router = APIRouter()


@router.post("", response_model=DocumentRead, status_code=201)
@limiter.limit("20/hour")
def upload_document(request: Request, file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return DocumentService(db).upload_and_index(user, file)


@router.get("", response_model=list[DocumentRead])
def list_documents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return DocumentService(db).list_documents(user)


@router.delete("/{document_id}", status_code=204)
def delete_document(document_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    DocumentService(db).delete_document(user, document_id)
