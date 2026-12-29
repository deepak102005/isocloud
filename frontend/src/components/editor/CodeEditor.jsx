import Editor from '@monaco-editor/react';

export function CodeEditor({ value, onChange, language = 'javascript', onMount }) {
  return (
    <div className="h-full w-full overflow-hidden rounded-[6px] border border-[#E2E8F0] bg-white">
      <Editor
        height="100%"
        language={language === 'typescript' ? 'typescript' : 'javascript'}
        theme="light"
        value={value}
        onChange={(val) => onChange(val ?? '')}
        onMount={onMount}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
          lineNumbers: 'on',
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: 'on',
        }}
      />
    </div>
  );
}
