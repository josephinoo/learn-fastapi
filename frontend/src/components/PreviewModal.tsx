"use client";

import { useEffect, useRef, useState } from "react";

interface PreviewModalProps {
  code: string;
  onClose: () => void;
}

const INACTIVITY_TIMEOUT = 180; // 3 minutos, igual que en backend

export default function PreviewModal({ code, onClose }: PreviewModalProps) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [docsUrl, setDocsUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(INACTIVITY_TIMEOUT);
  const [expired, setExpired] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const pingRef = useRef<NodeJS.Timeout | null>(null);

  // Crear el preview al montar
  useEffect(() => {
    const createPreview = async () => {
      try {
        const resp = await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });
        if (!resp.ok) {
          const err = await resp.json();
          throw new Error(err.detail || "Error al crear el preview");
        }
        const data = await resp.json();
        setPreviewId(data.preview_id);
        setDocsUrl(data.docs_url);
        setLoading(false);
        startCountdown(data.preview_id);
      } catch (e: unknown) {
        setError((e as Error).message);
        setLoading(false);
      }
    };

    createPreview();

    return () => {
      // Al desmontar, limpiar timers
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (pingRef.current) clearInterval(pingRef.current);
    };
  }, []);

  const startCountdown = (pid: string) => {
    // Polling de estado cada 5 segundos para mantener el timer sincronizado con backend
    pingRef.current = setInterval(async () => {
      try {
        const resp = await fetch(`/api/preview/${pid}/_status`);
        if (!resp.ok) {
          setExpired(true);
          clearInterval(pingRef.current!);
          clearInterval(intervalRef.current!);
          return;
        }
        const data = await resp.json();
        setRemaining(data.remaining_seconds);
        if (data.remaining_seconds <= 0) {
          setExpired(true);
          clearInterval(pingRef.current!);
          clearInterval(intervalRef.current!);
        }
      } catch {
        setExpired(true);
      }
    }, 5000);

    // Countdown visual local (actualiza cada segundo)
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleClose = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (pingRef.current) clearInterval(pingRef.current);
    if (previewId) {
      // Matar el contenedor inmediatamente al cerrar
      await fetch(`/api/preview/${previewId}/_kill`, { method: "DELETE" }).catch(() => {});
    }
    onClose();
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const progressPct = Math.max(0, (remaining / INACTIVITY_TIMEOUT) * 100);
  const timerColor =
    remaining > 60 ? "#22c55e" : remaining > 30 ? "#f59e0b" : "#ef4444";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="relative w-[90vw] max-w-[1100px] h-[85vh] bg-surface-dim border border-outline-variant rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-surface-container-high border-b border-outline-variant shrink-0">
          <div className="flex items-center gap-3">
            <span
              className="material-symbols-outlined text-[20px]"
              style={{ color: "#60a5fa", fontVariationSettings: "'FILL' 1" }}
            >
              rocket_launch
            </span>
            <div>
              <h3 className="text-on-surface font-semibold text-sm">
                Preview Live — Tu API en ejecución
              </h3>
              {previewId && (
                <p className="text-on-surface-variant text-xs font-mono opacity-60">
                  ID: {previewId.slice(0, 8)}...
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Countdown */}
            {!loading && !expired && (
              <div className="flex items-center gap-2">
                <div className="relative w-28 h-1.5 bg-surface-variant rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: timerColor,
                    }}
                  />
                </div>
                <span
                  className="text-xs font-mono font-bold"
                  style={{ color: timerColor }}
                >
                  {formatTime(remaining)}
                </span>
              </div>
            )}

            <button
              onClick={handleClose}
              className="flex items-center gap-1.5 text-on-surface-variant hover:text-error transition-colors text-sm px-2 py-1 rounded"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
              Cerrar
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 relative overflow-hidden">
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-on-surface-variant bg-surface-dim">
              <span className="material-symbols-outlined text-5xl animate-spin text-primary">
                sync
              </span>
              <div className="text-center">
                <p className="font-semibold text-on-surface">
                  Levantando tu API…
                </p>
                <p className="text-sm opacity-60 mt-1">
                  Se está creando el contenedor sandbox con tu código
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-error bg-surface-dim px-8 text-center">
              <span className="material-symbols-outlined text-5xl">error</span>
              <p className="font-semibold text-lg">Error al iniciar el Preview</p>
              <pre className="text-sm bg-error-container/20 border border-error-container/40 rounded-lg p-3 text-left max-w-xl w-full whitespace-pre-wrap">
                {error}
              </pre>
              <button
                onClick={handleClose}
                className="mt-2 px-4 py-2 bg-surface-variant rounded-lg text-on-surface hover:opacity-80"
              >
                Cerrar
              </button>
            </div>
          )}

          {expired && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-on-surface-variant bg-surface-dim">
              <span className="material-symbols-outlined text-5xl text-tertiary">
                hourglass_empty
              </span>
              <p className="font-semibold text-on-surface text-lg">
                El preview expiró
              </p>
              <p className="text-sm opacity-70">
                El contenedor sandbox fue destruido después de 3 minutos de
                inactividad.
              </p>
              <button
                onClick={handleClose}
                className="mt-3 px-5 py-2 bg-primary text-on-primary rounded-lg font-bold hover:opacity-90"
              >
                Cerrar
              </button>
            </div>
          )}

          {docsUrl && !expired && (
            <iframe
              src={docsUrl}
              className="w-full h-full border-0"
              title="Swagger UI — Tu API en vivo"
            />
          )}
        </div>

        {/* Footer hint */}
        {!loading && !expired && !error && (
          <div className="px-5 py-2 bg-surface-container text-on-surface-variant text-xs border-t border-outline-variant/30 flex items-center gap-2 shrink-0">
            <span className="material-symbols-outlined text-[14px] text-tertiary">
              info
            </span>
            El contenedor se destruirá automáticamente tras{" "}
            <strong>3 minutos sin requests</strong>. Los datos no son persistentes.
          </div>
        )}
      </div>
    </div>
  );
}
