import json

from fastapi import HTTPException
from langchain_core.messages import HumanMessage, SystemMessage
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.document import DocumentChunk
from models.quiz import Quiz
from models.user import User
from rag.providers import get_chat_model, parse_json_response
from schemas.quiz import QuizEvaluateRequest, QuizEvaluateResponse, QuizGenerateRequest, QuizRead

QUIZ_PROMPT = """Create a study quiz from only the supplied context.
Return strict JSON: {"questions":[{"type":"mcq|true_false|short_answer","question":"...","options":[],"correct_answer":"...","explanation":"..."}]}.
Include a balanced mix of MCQ, true/false, and short answer questions."""


class QuizService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def generate(self, user: User, payload: QuizGenerateRequest) -> QuizRead:
        ids = payload.document_ids or ([payload.document_id] if payload.document_id else [])
        if not ids:
            raise HTTPException(status_code=400, detail="Select at least one document")
        chunks = list(self.db.scalars(select(DocumentChunk).where(DocumentChunk.user_id == user.id, DocumentChunk.document_id.in_(ids)).limit(30)))
        if not chunks:
            raise HTTPException(status_code=404, detail="No indexed content found")
        context = "\n\n".join(chunk.content for chunk in chunks)[:18000]
        user_prompt = f"Difficulty: {payload.difficulty}\nQuestion count: {payload.question_count}\nContext:\n{context}"
        try:
            response = get_chat_model().invoke([SystemMessage(content=QUIZ_PROMPT), HumanMessage(content=user_prompt)])
            data = parse_json_response(str(response.content))
        except Exception:
            data = self._fallback_quiz(context, payload.question_count)
        quiz = Quiz(
            user_id=user.id,
            document_id=payload.document_id,
            difficulty=payload.difficulty,
            questions_json=json.dumps(data["questions"]),
        )
        self.db.add(quiz)
        self.db.commit()
        self.db.refresh(quiz)
        return self._read(quiz)

    def list(self, user: User) -> list[QuizRead]:
        rows = self.db.scalars(select(Quiz).where(Quiz.user_id == user.id).order_by(Quiz.created_at.desc()))
        return [self._read(row) for row in rows]

    def evaluate(self, user: User, quiz_id: int, payload: QuizEvaluateRequest) -> QuizEvaluateResponse:
        quiz = self.db.scalar(select(Quiz).where(Quiz.user_id == user.id, Quiz.id == quiz_id))
        if quiz is None:
            raise HTTPException(status_code=404, detail="Quiz not found")
        questions = json.loads(quiz.questions_json)
        feedback = []
        score = 0
        for index, question in enumerate(questions):
            given = payload.answers.get(str(index), "").strip().lower()
            correct = str(question["correct_answer"]).strip().lower()
            is_correct = given == correct
            score += int(is_correct)
            feedback.append({"question": question["question"], "correct": is_correct, "correct_answer": question["correct_answer"]})
        return QuizEvaluateResponse(score=score, total=len(questions), feedback=feedback)

    def delete(self, user: User, quiz_id: int) -> None:
        quiz = self.db.scalar(select(Quiz).where(Quiz.user_id == user.id, Quiz.id == quiz_id))
        if quiz is not None:
            self.db.delete(quiz)
            self.db.commit()

    def _read(self, row: Quiz) -> QuizRead:
        return QuizRead(id=row.id, document_id=row.document_id, difficulty=row.difficulty, questions=json.loads(row.questions_json), created_at=row.created_at)

    def _fallback_quiz(self, context: str, count: int) -> dict:
        sentences = [part.strip() for part in context.replace("\n", " ").split(".") if len(part.strip()) > 20]
        questions = []
        for idx, sentence in enumerate(sentences[: max(1, count)]):
            questions.append(
                {
                    "type": "short_answer",
                    "question": f"Explain this concept from the document: {sentence[:120]}",
                    "options": [],
                    "correct_answer": sentence,
                    "explanation": "Generated from the uploaded material while the AI provider was rate limited.",
                }
            )
        if not questions:
            questions.append(
                {
                    "type": "true_false",
                    "question": "The uploaded material contains readable text.",
                    "options": [],
                    "correct_answer": "true",
                    "explanation": "A fallback question was generated because the AI provider was rate limited.",
                }
            )
        return {"questions": questions}
