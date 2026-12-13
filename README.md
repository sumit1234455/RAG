# StudyForge AI - RAG Learning Assistant

StudyForge AI is a full-stack learning platform where students upload PDFs, DOCX files, or TXT notes and ask grounded questions against their own material. It includes document management, RAG chat with citations, summaries, quiz generation, exports, analytics, JWT auth, PostgreSQL persistence, FAISS vector search, and Docker deployment.

## Stack

- Frontend: React, TypeScript, Tailwind CSS, ShadCN-style components, React Query
- Backend: FastAPI, SQLAlchemy, LangChain, OpenAI or Gemini, FAISS
- Data: PostgreSQL, per-user FAISS indexes, optional Redis-ready rate limiting
- Deployment: Docker and Docker Compose

## Project Structure

```text
backend/
  api/              REST route modules
  auth/             JWT and password security
  core/             config, database, logging, rate limit
  models/           SQLAlchemy models
  repositories/     persistence layer
  rag/              loaders, embeddings, vector store
  schemas/          Pydantic contracts
  services/         business logic
  tests/            unit tests
frontend/
  src/components/   layout and UI primitives
  src/pages/        dashboard, documents, chat, summaries, quizzes, analytics
  src/hooks/        auth provider
  src/services/     typed API client
  src/types/        API types
docs/API.md         endpoint documentation
```

## Quick Start

1. Create backend env:

```bash
cp backend/.env.example backend/.env
```

2. Add either OpenAI or Gemini credentials in `backend/.env`.

3. Start the stack:

```bash
docker compose up --build
```

4. Open `http://localhost:5173`.

The backend API runs at `http://localhost:8000`, with OpenAPI docs at `http://localhost:8000/docs`.

## Local Development

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## RAG Behavior

When a document is uploaded, the backend extracts text, chunks it with overlap, embeds chunks, stores chunk metadata in PostgreSQL, and appends vectors to a per-user FAISS index. When a user asks a question, the API retrieves relevant chunks, sends only that context to the LLM, and returns the answer with source excerpts.

The system prompt explicitly forbids unsupported answers. If retrieved content is insufficient, the assistant must reply that the answer was not found in the uploaded material.

## Environment Variables

See [backend/.env.example](/Users/sumitkumar/Desktop/minor2/heartcpp/backend/.env.example) and [frontend/.env.example](/Users/sumitkumar/Desktop/minor2/heartcpp/frontend/.env.example).

Important backend values:

- `DATABASE_URL`
- `SECRET_KEY`
- `LLM_PROVIDER`
- `OPENAI_API_KEY` or `GEMINI_API_KEY`
- `UPLOAD_DIR`
- `VECTOR_DIR`
- `MAX_UPLOAD_MB`

## Tests

```bash
cd backend
pytest
```

```bash
cd frontend
npm run build
```

## Production Notes

- Use a strong `SECRET_KEY`.
- Run Alembic migrations in release jobs: `alembic upgrade head`.
- Store uploads and FAISS indexes on persistent volumes.
- Put the API behind TLS and configure strict `CORS_ORIGINS`.
- Replace exact-match quiz evaluation with semantic grading if desired.
- Add object storage for large deployments.
# RAG
