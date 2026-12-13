# StudyForge AI API

Base URL: `/api/v1`

Authentication uses a JWT bearer token returned by `POST /auth/login`.

## Authentication

- `POST /auth/register` creates a user.
- `POST /auth/login` returns `{ access_token, token_type }`.
- `GET /auth/me` returns the current user.

## Documents

- `POST /documents` accepts multipart form data with a `file` field. Supported: PDF, DOCX, TXT.
- `GET /documents` lists uploaded documents.
- `DELETE /documents/{document_id}` removes document metadata and the stored upload.

Upload processing extracts text, chunks it, stores chunk metadata in PostgreSQL, and appends embeddings to a per-user FAISS index.

## Chat

- `POST /chats` creates a chat.
- `GET /chats` lists chats.
- `GET /chats/{chat_id}/messages` lists persisted messages.
- `POST /chats/ask` asks a grounded RAG question.
- `POST /chats/ask/stream` returns Server-Sent Events.
- `GET /chats/{chat_id}/export` exports a chat PDF.

`POST /chats/ask` body:

```json
{
  "question": "What is photosynthesis?",
  "chat_id": 1,
  "document_ids": [1, 2]
}
```

The assistant is instructed to answer only from retrieved chunks and to say it cannot find the answer when context is insufficient.

## Summaries

- `POST /summaries/{document_id}` generates a short summary, detailed summary, key concepts, definitions, and notes.
- `GET /summaries` lists generated summaries.

## Quizzes

- `POST /quizzes` generates MCQ, true/false, and short-answer questions.
- `GET /quizzes` lists quizzes.
- `POST /quizzes/{quiz_id}/evaluate` evaluates answers by exact match.
- `GET /quizzes/{quiz_id}/export` exports a quiz PDF.

## Analytics

- `GET /analytics/dashboard` returns total users, documents, questions, quizzes, and most active users.
