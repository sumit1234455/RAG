from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from api.routes import api_router
from core.config import settings
from core.database import Base, engine
from core.logging import configure_logging
from core.rate_limit import limiter
import models  # noqa: F401

configure_logging()

app = FastAPI(
    title=f"{settings.app_name} API",
    version="1.0.0",
    description="Production-ready RAG learning assistant API with JWT auth, FAISS retrieval, summaries, quizzes, and analytics.",
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": settings.app_name}
