from fastapi import APIRouter, HTTPException, Depends
from sqlmodel import Session, select
from models.progress import Progress
from db import engine
from pydantic import BaseModel
from typing import List

router = APIRouter()

def get_session():
    with Session(engine) as session:
        yield session

class ProgressResponse(BaseModel):
    session_id: str
    completed_lessons: List[str]
    total_lessons: int

class CompleteLessonRequest(BaseModel):
    session_id: str
    lesson_id: str
    total_lessons: int

@router.get("/{session_id}", response_model=ProgressResponse)
def get_progress(session_id: str, session: Session = Depends(get_session)):
    statement = select(Progress).where(Progress.session_id == session_id)
    progress = session.exec(statement).first()
    
    if not progress:
        return ProgressResponse(session_id=session_id, completed_lessons=[], total_lessons=0)
        
    return ProgressResponse(
        session_id=progress.session_id,
        completed_lessons=progress.completed_lessons,
        total_lessons=progress.total_lessons
    )

@router.post("/complete", response_model=ProgressResponse)
def complete_lesson(req: CompleteLessonRequest, session: Session = Depends(get_session)):
    statement = select(Progress).where(Progress.session_id == req.session_id)
    progress = session.exec(statement).first()
    
    if not progress:
        progress = Progress(
            session_id=req.session_id, 
            total_lessons=req.total_lessons
        )
        progress.completed_lessons = [req.lesson_id]
        session.add(progress)
    else:
        completed = progress.completed_lessons
        if req.lesson_id not in completed:
            completed.append(req.lesson_id)
            progress.completed_lessons = completed
        progress.total_lessons = req.total_lessons
        session.add(progress)
        
    session.commit()
    session.refresh(progress)
    
    return ProgressResponse(
        session_id=progress.session_id,
        completed_lessons=progress.completed_lessons,
        total_lessons=progress.total_lessons
    )
