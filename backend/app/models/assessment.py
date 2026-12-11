"""Pydantic schemas for Aptitude and Technical (MCQ + Coding) assessments."""

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

from app.models.company import DriveSession


class McqQuestionPublic(BaseModel):
    """MCQ question sent to students (excludes the correct answer index)."""

    id: str
    round_type: Literal["aptitude", "technical"]
    category: str
    difficulty: Literal["Easy", "Medium", "Hard"]
    prompt: str
    options: List[str]


class SampleTestCase(BaseModel):
    """Visible example test case shown for a coding challenge."""

    args: List[Any]
    expected: Any
    explanation: str = ""


class CodingProblemPublic(BaseModel):
    """Coding challenge sent to students (excludes hidden test cases)."""

    id: str
    title: str
    difficulty: Literal["Easy", "Medium", "Hard"]
    description: str
    function_name: str
    starter_code: str
    sample_cases: List[SampleTestCase]


class AptitudeTestResponse(BaseModel):
    """Payload returned when a student opens the Aptitude round."""

    drive: DriveSession
    duration_minutes: int
    questions: List[McqQuestionPublic]


class TechnicalTestResponse(BaseModel):
    """Payload returned when a student opens the Technical & Coding round."""

    drive: DriveSession
    duration_minutes: int
    mcqs: List[McqQuestionPublic]
    coding_problems: List[CodingProblemPublic]


class AptitudeSubmitRequest(BaseModel):
    """Student's selected option indices keyed by question ID."""

    answers: Dict[str, int] = Field(default_factory=dict)


class RunCodeRequest(BaseModel):
    """Request to test Python code against visible sample cases."""

    problem_id: str
    code: str


class TechnicalSubmitRequest(BaseModel):
    """Student's MCQ answers and Python code solutions for Round 2."""

    mcq_answers: Dict[str, int] = Field(default_factory=dict)
    coding_submissions: Dict[str, str] = Field(default_factory=dict)


class TestCaseResult(BaseModel):
    """Execution outcome for a single coding test case."""

    case_number: int
    is_sample: bool
    passed: bool
    args: List[Any]
    expected: Any
    actual: Optional[Any] = None
    error: Optional[str] = None


class CodingProblemResult(BaseModel):
    """Summary of all test cases for one coding problem."""

    problem_id: str
    title: str
    passed_count: int
    total_count: int
    score_percent: float
    cases: List[TestCaseResult]


class CategoryPerformance(BaseModel):
    """Accuracy breakdown for one topic/category inside a round."""

    category: str
    correct: int
    total: int
    accuracy_percent: float


class McqQuestionFeedback(BaseModel):
    """Post-submission review for a single MCQ."""

    question_id: str
    category: str
    prompt: str
    options: List[str]
    selected_index: Optional[int]
    correct_index: int
    is_correct: bool
    explanation: str


class RoundSubmissionResponse(BaseModel):
    """Result returned after submitting Aptitude or Technical rounds."""

    drive: DriveSession
    round_name: Literal["aptitude", "technical"]
    score_percent: float
    cutoff: int
    passed: bool
    summary: str
    mcq_score_percent: float
    coding_score_percent: Optional[float] = None
    category_breakdown: List[CategoryPerformance] = []
    mistakes_summary: List[str] = []
    improvement_suggestions: List[str] = []
    mcq_feedback: List[McqQuestionFeedback] = []
    coding_feedback: List[CodingProblemResult] = []
