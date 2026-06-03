from pydantic import BaseModel
from typing import Optional, Literal, Dict, Any

class TestSpec(BaseModel):
    method: Literal["GET", "POST", "PUT", "DELETE"]
    path: str
    body: Optional[Dict[str, Any]] = None
    expected_output: Dict[str, Any]

class Lesson(BaseModel):
    id: str
    title: str
    category: str
    explanation: str
    initial_code: str
    solution_code: str
    test: TestSpec
