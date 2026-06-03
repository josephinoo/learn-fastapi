"use client";

import { use, useState } from "react";
import Sidebar from "@/components/Sidebar";
import CodeEditor from "@/components/CodeEditor";
import OutputPanel from "@/components/OutputPanel";
import LessonContent from "@/components/LessonContent";
import PreviewModal from "@/components/PreviewModal";
import { useLesson } from "@/hooks/useLesson";

export default function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  // Unify the params unwrap as needed in Next.js 15
  const { lessonId } = use(params);
  
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [outputHeight, setOutputHeight] = useState(300);
  const [showPreview, setShowPreview] = useState(false);

  const {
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
  } = useLesson(lessonId);

  if (loading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center text-on-surface">
        <span className="material-symbols-outlined animate-spin mr-2">refresh</span>
        Cargando lección...
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="h-screen bg-background flex items-center justify-center text-on-surface">
        Lección no encontrada.
      </div>
    );
  }

  const completedCount = progress?.completed_lessons.length || 0;
  const totalCount = allLessons.length;
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <>
      <Sidebar 
        lessons={allLessons} 
        currentLessonId={lessonId} 
        completedLessonIds={progress?.completed_lessons || []}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* TopAppBar */}
      <header className={`fixed top-0 right-0 h-16 bg-surface-dim border-b border-outline-variant z-40 flex items-center justify-between px-gutter transition-all duration-300 ${sidebarCollapsed ? 'ml-sidebar-collapsed w-[calc(100%-80px)]' : 'ml-[var(--spacing-sidebar-width)] w-[calc(100%-var(--spacing-sidebar-width))]'}`}>
        <div className="flex items-center gap-4">
          <span className="font-label-caps text-label-caps text-on-surface-variant px-3 py-1 bg-surface-variant rounded border border-outline-variant uppercase">
            {lesson.category}
          </span>
          <h2 className="font-headline-sm text-headline-sm text-on-surface">{lesson.title}</h2>
        </div>
        
        <div className="flex items-center gap-6 flex-1 justify-center max-w-md mx-8">
          <div className="w-full bg-surface-variant h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-secondary to-primary h-full transition-all duration-500 ease-out" 
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <span className="font-label-caps text-label-caps whitespace-nowrap text-on-surface-variant">
            {completedCount} / {totalCount} ({Math.round(progressPercentage)}%)
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={resetCode}
            className="flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors px-3 py-1.5 rounded text-body-sm"
          >
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Reset
          </button>
          <button 
            onClick={showSolution}
            className="flex items-center gap-2 text-tertiary hover:opacity-80 transition-colors px-3 py-1.5 rounded text-body-sm"
          >
            <span className="material-symbols-outlined text-[18px]">lightbulb</span>
            Solución
          </button>
          <button 
            onClick={handleRun}
            disabled={running}
            className="bg-primary hover:opacity-90 active:scale-95 duration-100 text-on-primary px-6 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
            {running ? "Ejecutando..." : "Run"}
          </button>
        </div>
      </header>

      {/* Main Content Grid */}
      <main className={`pt-16 h-full flex flex-col md:flex-row overflow-hidden transition-all duration-300 ${sidebarCollapsed ? 'ml-[80px]' : 'ml-[var(--spacing-sidebar-width)]'}`}>
        {/* Left Panel: Instructional */}
        <section className="flex-1 min-w-[320px] max-w-[720px] h-full overflow-y-auto p-section-padding custom-scrollbar border-r border-outline-variant">
          <div className="max-w-2xl mx-auto">
            <h3 className="font-display-lg text-display-lg mb-6 text-on-surface">{lesson.title}</h3>
            <LessonContent explanation={lesson.explanation} lesson={lesson} />
          </div>
        </section>

        {/* Right Panel: Editor & Output */}
        <section className="flex-[1.2] flex flex-col h-full bg-surface-container-lowest relative">
          {/* IDE Header */}
          <div className="bg-surface-dim h-10 flex items-center px-4 border-b border-outline-variant justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-error/40"></div>
                <div className="w-3 h-3 rounded-full bg-tertiary/40"></div>
                <div className="w-3 h-3 rounded-full bg-primary/40"></div>
              </div>
              <div className="ml-4 px-3 py-1 bg-surface-variant rounded-t-lg border-x border-t border-outline-variant flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary">terminal</span>
                <span className="font-label-caps text-[12px] text-on-surface">main.py</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[12px] text-on-surface-variant opacity-50 font-code-block">UTF-8</span>
            </div>
          </div>

          {/* Code Area */}
          <div className="flex-col flex" style={{ height: `calc(100% - ${outputHeight}px)` }}>
            <div className="flex-1 overflow-hidden">
              <CodeEditor code={code} onChange={(v) => setCode(v || "")} />
            </div>
          </div>

          {/* Resizer Handle */}
          <div 
            className="h-1 bg-outline-variant/30 hover:bg-primary/50 cursor-ns-resize transition-colors shrink-0 z-10 relative group"
            onMouseDown={(e) => {
              e.preventDefault();
              document.body.style.cursor = 'ns-resize';
              
              const startY = e.clientY;
              const startHeight = outputHeight;
              
              const handleMouseMove = (moveEvent: MouseEvent) => {
                const delta = startY - moveEvent.clientY;
                // Min height 100px, max height window.innerHeight - 200px
                const newHeight = Math.max(100, Math.min(window.innerHeight - 200, startHeight + delta));
                setOutputHeight(newHeight);
              };
              
              const handleMouseUp = () => {
                document.body.style.cursor = 'default';
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
              };
              
              document.addEventListener('mousemove', handleMouseMove);
              document.addEventListener('mouseup', handleMouseUp);
            }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-1 rounded-full bg-outline-variant group-hover:bg-primary transition-colors"></div>
          </div>

          {/* Output Panel */}
          <div 
            className="bg-surface-container flex flex-col shadow-2xl shrink-0"
            style={{ height: `${outputHeight}px` }}
          >
            <div className="bg-surface-dim px-4 py-2 border-b border-outline-variant/30 flex items-center gap-2 shrink-0">
              <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">OUTPUT</span>
              {running ? (
                <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
              ) : (
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
              )}
            </div>
            <OutputPanel
              result={result}
              running={running}
              lesson={lesson}
              onExplore={() => setShowPreview(true)}
            />
          </div>
        </section>
      </main>

      {/* Live Preview Modal */}
      {showPreview && (
        <PreviewModal
          code={code}
          onClose={() => setShowPreview(false)}
        />
      )}
    </>
  );
}
