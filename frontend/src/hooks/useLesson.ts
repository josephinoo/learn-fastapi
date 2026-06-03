import { useState, useEffect } from "react";
import { Lesson, RunResult, Progress } from "@/lib/types";
import { fetchLesson, runCode, fetchProgress, markLessonComplete, fetchLessons } from "@/lib/api";

export function useLesson(lessonId: string) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [code, setCode] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [allLessons, setAllLessons] = useState<Lesson[]>([]);

  useEffect(() => {
    // Generate or get sessionId
    let sid = localStorage.getItem("session_id");
    if (!sid) {
      sid = Math.random().toString(36).substring(2, 15);
      localStorage.setItem("session_id", sid);
    }

    async function loadData() {
      setLoading(true);
      try {
        const [lessonData, lessonsData, progressData] = await Promise.all([
          fetchLesson(lessonId),
          fetchLessons(),
          fetchProgress(sid!)
        ]);
        
        setLesson(lessonData);
        setCode(lessonData.initial_code);
        setAllLessons(lessonsData);
        setProgress(progressData);
      } catch (error) {
        console.error("Error loading data", error);
      } finally {
        setLoading(false);
      }
    }
    
    if (lessonId) {
      loadData();
      setResult(null); // Reset result on lesson change
    }
  }, [lessonId]);

  const handleRun = async () => {
    if (!lesson) return;
    setRunning(true);
    setResult(null);
    try {
      const res = await runCode(
        code,
        lesson.id,
        lesson.test.method,
        lesson.test.path,
        lesson.test.body,
        lesson.test.expected_output
      );
      setResult(res);
      
      if (res.passed) {
        const sid = localStorage.getItem("session_id");
        if (sid) {
          const updatedProgress = await markLessonComplete(sid, lesson.id, allLessons.length);
          setProgress(updatedProgress);
        }
      }
    } catch (error: any) {
      setResult({
        success: false,
        error: error.message || "An error occurred",
        output: null,
        execution_time_ms: 0,
        passed: false,
        hint: null,
        routes: []
      });
    } finally {
      setRunning(false);
    }
  };

  const showSolution = () => {
    if (lesson) {
      setCode(lesson.solution_code);
    }
  };

  const resetCode = () => {
    if (lesson) {
      setCode(lesson.initial_code);
      setResult(null);
    }
  };

  return {
    lesson,
    allLessons,
    code,
    setCode,
    loading,
    running,
    result,
    progress,
    handleRun,
    showSolution,
    resetCode,
  };
}
