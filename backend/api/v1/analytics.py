from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from auth.dependencies import get_current_user
from core.database import get_db
from models.user import User
from schemas.analytics import DashboardAnalytics
from services.analytics_service import AnalyticsService

router = APIRouter()


@router.get("/dashboard", response_model=DashboardAnalytics)
def dashboard(_: User = Depends(get_current_user), db: Session = Depends(get_db)) -> DashboardAnalytics:
    return AnalyticsService(db).dashboard()
