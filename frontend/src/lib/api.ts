import { Lesson, RunResult, Progress } from "./types";

const API_BASE = "/api";

export async function fetchLessons(): Promise<Lesson[]> {
  const res = await fetch(`${API_BASE}/lessons`);
  if (!res.ok) throw new Error("Failed to fetch lessons");
  return res.json();
}

export async function fetchLesson(id: string): Promise<Lesson> {
  const res = await fetch(`${API_BASE}/lessons/${id}`);
  if (!res.ok) throw new Error("Failed to fetch lesson");
  return res.json();
}

export async function runCode(
  code: string,
  lessonId: string,
  method: string,
  path: string,
  body?: Record<string, any>,
  expected_output?: Record<string, any>
): Promise<RunResult> {
  const res = await fetch(`${API_BASE}/run-code`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      code,
      lesson_id: lessonId,
      method,
      path,
      body,
      expected_output,
    }),
  });
  if (!res.ok) throw new Error("Failed to execute code");
  return res.json();
}

export async function fetchProgress(sessionId: string): Promise<Progress> {
  const res = await fetch(`${API_BASE}/progress/${sessionId}`);
  if (!res.ok) throw new Error("Failed to fetch progress");
  return res.json();
}

export async function markLessonComplete(
  sessionId: string,
  lessonId: string,
  totalLessons: number
): Promise<Progress> {
  const res = await fetch(`${API_BASE}/progress/complete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      session_id: sessionId,
      lesson_id: lessonId,
      total_lessons: totalLessons,
    }),
  });
  if (!res.ok) throw new Error("Failed to mark lesson complete");
  return res.json();
}
