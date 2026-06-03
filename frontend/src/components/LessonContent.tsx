import ReactMarkdown from "react-markdown";
import { Lesson } from "@/lib/types";

interface LessonContentProps {
  explanation: string;
  lesson?: Lesson;
}

export default function LessonContent({ explanation, lesson }: LessonContentProps) {
  return (
    <div className="prose prose-invert max-w-none text-on-surface-variant space-y-4">
      <ReactMarkdown
        components={{
          code({ node, inline, className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || "");
            return !inline ? (
              <div className="bg-surface-container-highest rounded-xl overflow-hidden my-8 border border-outline-variant">
                <div className="px-4 py-2 bg-surface-variant flex items-center justify-between">
                  <span className="font-label-caps text-label-caps text-on-surface-variant uppercase">{match?.[1] || "Código"}</span>
                  <span className="material-symbols-outlined text-on-surface-variant text-[16px]">content_copy</span>
                </div>
                <div className="p-6 font-code-block text-code-block whitespace-pre overflow-x-auto text-on-surface">
                  <code className={className} {...props}>
                    {children}
                  </code>
                </div>
              </div>
            ) : (
              <code className="text-primary font-mono bg-surface-variant px-1.5 rounded" {...props}>
                {children}
              </code>
            );
          },
          h1: ({ children }) => <h1 className="font-display-lg text-display-lg mb-6 text-on-surface">{children}</h1>,
          h2: ({ children }) => <h2 className="font-headline-md text-headline-md mt-8 mb-4 text-on-surface">{children}</h2>,
          h3: ({ children }) => <h3 className="font-headline-sm text-headline-sm mt-6 mb-3 text-on-surface">{children}</h3>,
          p: ({ children }) => <p className="font-body-md text-body-md leading-relaxed mb-4">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-6 mb-4 font-body-md space-y-2">{children}</ul>,
          a: ({ children, href }) => <a href={href} className="text-primary hover:underline">{children}</a>,
        }}
      >
        {explanation}
      </ReactMarkdown>

      {lesson && lesson.test && (
        <div className="mt-12 pt-8 border-t border-outline-variant">
          <h4 className="font-headline-md text-headline-md mb-4 text-primary flex items-center gap-2">
            <span className="material-symbols-outlined">assignment</span>
            Tu tarea:
          </h4>
          <p className="font-body-md text-body-md text-on-surface mb-6">
            Crea un endpoint que responda a esta petición:
          </p>
          <div className="grid grid-cols-1 gap-4">
            <div className="bg-surface-container-low p-5 rounded-xl border-l-4 border-primary shadow-sm">
              <span className="font-label-caps text-label-caps text-primary block mb-1">MÉTODO</span>
              <span className="font-headline-sm text-headline-sm font-bold">{lesson.test.method}</span>
            </div>
            
            <div className="bg-surface-container-low p-5 rounded-xl border-l-4 border-secondary shadow-sm">
              <span className="font-label-caps text-label-caps text-secondary block mb-1">ENDPOINT</span>
              <span className="font-headline-sm text-headline-sm font-bold">{lesson.test.path}</span>
            </div>
            
            {lesson.test.body && (
              <div className="bg-surface-container-low p-5 rounded-xl border-l-4 border-tertiary shadow-sm">
                <span className="font-label-caps text-label-caps text-tertiary block mb-1">CUERPO (JSON)</span>
                <pre className="font-code-block text-body-sm mt-2 text-on-surface">
                  {JSON.stringify(lesson.test.body, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
