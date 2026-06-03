export interface Lesson {
  id: string;
  title: string;
  category: string;
  explanation: string;
  initial_code: string;
  solution_code: string;
  test: {
    method: "GET" | "POST" | "PUT" | "DELETE";
    path: string;
    body?: Record<string, any>;
    expected_output: Record<string, any>;
  };
}

export interface RouteInfo {
  method: string;
  path: string;
}

export interface RunResult {
  success: boolean;
  output: any | null;
  error: string | null;
  execution_time_ms: number;
  passed: boolean;
  hint: string | null;
  routes: RouteInfo[];
}

export interface Progress {
  session_id: string;
  completed_lessons: string[];
  total_lessons: number;
}
