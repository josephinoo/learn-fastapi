from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from db import create_db_and_tables
from routes import lessons, runner, progress, preview

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    yield

app = FastAPI(lifespan=lifespan, title="FastAPI Learning Platform")

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Permitir todos para el entorno de desarrollo
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir routers
app.include_router(lessons.router, prefix="/api/lessons", tags=["lessons"])
app.include_router(runner.router, prefix="/api/run-code", tags=["runner"])
app.include_router(progress.router, prefix="/api/progress", tags=["progress"])
app.include_router(preview.router, prefix="/api", tags=["preview"])

@app.get("/api/health")
def health_check():
    return {"status": "ok"}
