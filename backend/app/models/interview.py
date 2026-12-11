"""Pydantic schemas for the AI Voice Interview round."""

from typing import List
from pydantic import BaseModel, Field

from app.models.company import DriveSession


class InterviewQuestion(BaseModel):
    """A single interview question tailored to the company and role."""

    id: str
    topic: str
    prompt: str
    expected_concepts: List[str] = []


class InterviewTurnFeedback(BaseModel):
    """Evaluation returned for one answered interview question."""

    question_id: str
    topic: str
    question_prompt: str
    answer_text: str
    score: float
    feedback: str
    matched_concepts: List[str] = []


class StartInterviewResponse(BaseModel):
    """Payload returned when a student enters the AI Voice Interview room."""

    drive: DriveSession
    questions: List[InterviewQuestion]
    existing_turns: List[InterviewTurnFeedback] = []


class InterviewAnswerRequest(BaseModel):
    """Submitted spoken/typed answer for one interview question."""

    question_id: str
    answer_text: str = Field(..., min_length=1, max_length=4000)


class InterviewFinishResponse(BaseModel):
    """Final evaluation after completing all interview questions."""

    drive: DriveSession
    interview_score: float
    cutoff: int
    passed: bool
    summary: str
    strengths: List[str]
    improvements: List[str]
    turns: List[InterviewTurnFeedback]
