import { RunResult, Lesson } from "@/lib/types";

interface OutputPanelProps {
  result: RunResult | null;
  running: boolean;
  lesson: Lesson | null;
  onExplore?: () => void;
}

export default function OutputPanel({ result, running, lesson, onExplore }: OutputPanelProps) {
  if (running) {
    return (
      <div className="flex-1 bg-surface-container-lowest p-6 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-on-surface-variant">
          <span className="material-symbols-outlined text-[32px] animate-spin text-primary">sync</span>
          <span className="font-body-sm text-body-sm">Ejecutando en sandbox aislado...</span>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex-1 p-6 font-code-block text-body-sm text-on-surface-variant flex items-center justify-center text-center opacity-60 overflow-y-auto custom-scrollbar">
        <div>
          <span className="material-symbols-outlined text-4xl mb-2 block">rocket_launch</span>
          <p>Haz clic en "Run" para ejecutar tu código y ver los resultados aquí.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-surface-container-lowest p-4 overflow-y-auto font-code-block text-code-block custom-scrollbar">
      {/* Status Header */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-outline-variant/30">
        <div className="flex items-center gap-2">
          {result.passed ? (
            <span className="flex items-center gap-1.5 text-primary font-bold">
              <span className="material-symbols-outlined text-[18px]">check_circle</span> ¡Correcto!
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-error font-bold">
              <span className="material-symbols-outlined text-[18px]">cancel</span> No pasó el test
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-on-surface-variant opacity-70 text-xs font-mono">
          <span className="material-symbols-outlined text-[14px]">schedule</span> {result.execution_time_ms} ms
        </div>
      </div>

      {/* Success Message */}
      {result.passed && (
        <div className="mb-3 p-3 bg-primary/10 border border-primary/20 rounded-lg flex items-center justify-between gap-3">
          <p className="text-primary text-xs font-body-sm flex items-center gap-2">
            <span className="text-[16px]">🎉</span> ¡Excelente! Tu código produce la respuesta correcta.
          </p>
          {onExplore && (
            <button
              onClick={onExplore}
              className="flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-secondary to-primary text-on-primary shadow-md shadow-primary/30 hover:opacity-90 active:scale-95 transition-all duration-100"
            >
              <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>rocket_launch</span>
              Explorar API
            </button>
          )}
        </div>
      )}

      {/* Discovered Routes */}
      {result.routes && result.routes.length > 0 && (
        <div className="mb-3 p-3 bg-secondary-container/10 border border-secondary-container/20 rounded-lg">
          <div className="flex items-center gap-1.5 text-secondary-container mb-2 font-label-caps text-label-caps uppercase">
            <span className="material-symbols-outlined text-[16px]">route</span> Rutas registradas en tu API
          </div>
          <div className="flex flex-wrap gap-2">
            {result.routes.map((route, i) => {
              const tested = lesson && route.method === lesson.test.method && route.path === lesson.test.path.split("?")[0].replace(/\/\d+/g, "/{id}");
              return (
                <div key={i} className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs ${
                  tested ? "bg-secondary-container/20 border border-secondary-container/30" : "bg-surface-variant border border-outline-variant"
                }`}>
                  <span className={`font-bold ${
                    route.method === "GET" ? "text-primary" :
                    route.method === "POST" ? "text-tertiary" :
                    route.method === "PUT" ? "text-secondary" :
                    "text-error"
                  }`}>
                    {route.method}
                  </span>
                  <span className="text-on-surface">{route.path}</span>
                  {tested && <span className="text-secondary text-[10px] uppercase tracking-wider ml-1">← testeada</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Hint (when test fails) */}
      {!result.passed && result.hint && (
        <div className="mb-3 p-3 bg-tertiary/10 border border-tertiary/20 rounded-lg">
          <div className="flex items-start gap-2">
            <span className="material-symbols-outlined text-[16px] text-tertiary shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>lightbulb</span>
            <p className="text-tertiary-fixed-dim text-xs font-body-sm leading-relaxed">{result.hint}</p>
          </div>
        </div>
      )}

      {/* Error Output */}
      {result.error && (
        <div className="mb-3">
          <div className="flex items-center gap-1.5 text-error mb-1.5 font-label-caps text-label-caps uppercase">
            <span className="material-symbols-outlined text-[16px]">warning</span> Error
          </div>
          <pre className="text-error bg-error-container/20 p-3 rounded-lg text-xs whitespace-pre-wrap border border-error-container/50 max-h-[150px] overflow-y-auto custom-scrollbar">
            {result.error}
          </pre>
        </div>
      )}

      {/* Output JSON */}
      {result.output !== null && result.output !== undefined && (
        <div>
          <div className="text-on-surface-variant mb-1.5 font-label-caps text-label-caps uppercase">
            Respuesta del servidor:
          </div>
          <pre className="text-on-surface bg-surface p-3 rounded-lg border border-outline-variant/50 max-h-[150px] overflow-y-auto custom-scrollbar">
            {typeof result.output === "object"
              ? JSON.stringify(result.output, null, 2)
              : String(result.output)}
          </pre>
        </div>
      )}
    </div>
  );
}
