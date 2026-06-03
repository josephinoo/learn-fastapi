import Editor from "@monaco-editor/react";

interface CodeEditorProps {
  code: string;
  onChange: (value: string | undefined) => void;
}

export default function CodeEditor({ code, onChange }: CodeEditorProps) {
  return (
    <div className="flex-1 w-full h-full bg-[#020617]">
      <Editor
        height="100%"
        language="python"
        theme="vs-dark"
        value={code}
        onChange={onChange}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          fontFamily: "'JetBrains Mono', monospace",
          wordWrap: "on",
          padding: { top: 24, bottom: 24 },
          scrollBeyondLastLine: false,
          lineNumbersMinChars: 3,
          lineDecorationsWidth: 10,
          renderLineHighlight: "none",
          scrollbar: {
            verticalScrollbarSize: 6,
            horizontalScrollbarSize: 6,
          },
        }}
        beforeMount={(monaco) => {
          // You could customize the theme completely here to match exactly
          // the colors of the provided HTML snippet.
          monaco.editor.defineTheme("custom-dark", {
            base: "vs-dark",
            inherit: true,
            rules: [
              { token: "keyword", foreground: "c678dd" },
              { token: "function", foreground: "61afef" },
              { token: "string", foreground: "98c379" },
              { token: "comment", foreground: "5c6370", fontStyle: "italic" },
              { token: "decorator", foreground: "d19a66" },
            ],
            colors: {
              "editor.background": "#020617",
              "editor.lineHighlightBackground": "#0f172a",
              "editorLineNumber.foreground": "#475569",
            },
          });
        }}
        onMount={(editor, monaco) => {
          monaco.editor.setTheme("custom-dark");
        }}
      />
    </div>
  );
}
