from fastapi import APIRouter

from api.v1 import analytics, auth, chats, documents, quizzes, summaries

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(chats.router, prefix="/chats", tags=["Chat"])
api_router.include_router(summaries.router, prefix="/summaries", tags=["Summaries"])
api_router.include_router(quizzes.router, prefix="/quizzes", tags=["Quizzes"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
