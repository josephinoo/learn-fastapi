import Link from "next/link";
import { Lesson } from "@/lib/types";

interface SidebarProps {
  lessons: Lesson[];
  currentLessonId: string;
  completedLessonIds: string[];
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ lessons, currentLessonId, completedLessonIds, collapsed, onToggle }: SidebarProps) {
  // Group lessons by category
  const groupedLessons = lessons.reduce((acc, lesson) => {
    if (!acc[lesson.category]) {
      acc[lesson.category] = [];
    }
    acc[lesson.category].push(lesson);
    return acc;
  }, {} as Record<string, Lesson[]>);

  return (
    <aside className={`w-[var(--spacing-sidebar-width)] h-screen fixed left-0 top-0 bg-surface-container border-r border-outline-variant flex flex-col py-section-padding z-50 transition-all duration-300 ${collapsed ? 'collapsed' : ''}`}>
      <button 
        onClick={onToggle}
        className="absolute -right-3 top-20 bg-surface-container border border-outline-variant rounded-full p-1 text-on-surface-variant hover:text-primary z-[60] shadow-md transition-transform"
        style={{ transform: collapsed ? 'translateX(12px)' : 'translateX(0)' }}
      >
        <span className="material-symbols-outlined text-[20px]">
          {collapsed ? 'chevron_right' : 'chevron_left'}
        </span>
      </button>

      <div className="px-6 mb-8 whitespace-nowrap overflow-hidden">
        <h1 className="font-headline-md text-headline-md font-bold text-on-surface">Learn FastAPI</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant opacity-70">Python Framework Pro</p>
      </div>
      
      <nav className="flex-1 overflow-y-auto px-2 custom-scrollbar">
        {Object.entries(groupedLessons).map(([category, catLessons]) => (
          <div key={category} className="mb-6">
            <p className="px-4 mb-2 font-label-caps text-label-caps text-on-surface-variant uppercase whitespace-nowrap overflow-hidden">
              {category}
            </p>
            {catLessons.map((lesson) => {
              const isActive = lesson.id === currentLessonId;
              const isCompleted = completedLessonIds.includes(lesson.id);
              
              return (
                <Link
                  key={lesson.id}
                  href={`/learn/${lesson.id}`}
                  className={`flex items-center px-4 py-2 my-1 transition-all duration-200 ${
                    isActive 
                      ? "text-on-secondary-container rounded-lg mx-2 bg-primary/10 hover:bg-primary/20 text-primary font-bold" 
                      : "text-on-surface-variant hover:text-on-surface hover:bg-primary/5 group"
                  }`}
                >
                  {isCompleted ? (
                    <span className="material-symbols-outlined shrink-0 mr-3 text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      check_circle
                    </span>
                  ) : (
                    <span className="material-symbols-outlined shrink-0 mr-3 text-[20px]">
                      radio_button_unchecked
                    </span>
                  )}
                  <span className="font-body-sm text-body-sm whitespace-nowrap overflow-hidden text-ellipsis">
                    {lesson.title}
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="mt-auto px-4 pt-4 border-t border-outline-variant/30">
        <div className="flex flex-col gap-1">
          <button className="flex items-center text-on-surface-variant hover:text-on-surface px-4 py-2 text-body-sm w-full text-left transition-colors whitespace-nowrap overflow-hidden">
            <span className="material-symbols-outlined shrink-0 mr-3 text-[18px]">settings</span>
            Ajustes
          </button>
          <a href="#" className="flex items-center text-on-surface-variant hover:text-on-surface px-4 py-2 text-body-sm w-full transition-colors whitespace-nowrap overflow-hidden">
            <span className="material-symbols-outlined shrink-0 mr-3 text-[18px]">menu_book</span>
            Documentación
          </a>
        </div>
      </div>
    </aside>
  );
}
