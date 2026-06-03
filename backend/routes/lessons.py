from fastapi import APIRouter, HTTPException
from typing import List
import json
import os
from models.lesson import Lesson

router = APIRouter()

def load_lessons() -> List[Lesson]:
    try:
        file_path = os.path.join(os.path.dirname(__file__), "..", "data", "lessons.json")
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            return [Lesson(**item) for item in data]
    except Exception as e:
        print(f"Error loading lessons: {e}")
        return []

@router.get("", response_model=List[Lesson])
def get_lessons():
    return load_lessons()

@router.get("/{lesson_id}", response_model=Lesson)
def get_lesson(lesson_id: str):
    lessons = load_lessons()
    for lesson in lessons:
        if lesson.id == lesson_id:
            return lesson
    raise HTTPException(status_code=404, detail="Lesson not found")
