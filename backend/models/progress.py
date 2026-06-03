from sqlmodel import SQLModel, Field
from typing import List, Optional
import json

class ProgressBase(SQLModel):
    session_id: str = Field(index=True, unique=True)
    # SQLite no soporta arrays nativamente de forma sencilla en SQLModel base, 
    # por lo que guardaremos los completados como un string JSON
    completed_lessons_json: str = "[]"
    total_lessons: int = 0

class Progress(ProgressBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

    @property
    def completed_lessons(self) -> List[str]:
        return json.loads(self.completed_lessons_json)

    @completed_lessons.setter
    def completed_lessons(self, value: List[str]):
        self.completed_lessons_json = json.dumps(value)
