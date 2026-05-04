import { useRef, useCallback, useEffect } from 'react';
import MonacoEditor from '@monaco-editor/react';
import { useStore } from '../../store/useStore';
import styles from './CollabEditor.module.css';

const DEBOUNCE_MS = 80;

const LANG_MAP = {
  javascript: 'javascript',
  typescript: 'typescript',
  python:     'python',
  html:       'html',
  css:        'css',
  json:       'json',
  markdown:   'markdown',
};

export default function CollabEditor({
  onCodeChange,
  onCursorMove,
  onSelectionChange,
  onTypingStart,
  onTypingStop,
}) {
  const { code, language, theme, setCode, cursors } = useStore();

  const editorRef     = useRef(null);
  const monacoRef     = useRef(null);
  const debounceTimer = useRef(null);
  const decorationIds = useRef([]);

  const handleChange = useCallback((value = '') => {
    setCode(value);

    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      onCodeChange?.(value, language);
    }, DEBOUNCE_MS);
  }, [language, onCodeChange, setCode]);

  const handleCursorChange = useCallback((e) => {
    if (!e?.position) return;
    onCursorMove?.({ lineNumber: e.position.lineNumber, column: e.position.column });
    onTypingStart?.();

    clearTimeout(window.__typingStopTimer);
    window.__typingStopTimer = setTimeout(() => onTypingStop?.(), 1500);
  }, [onCursorMove, onTypingStart, onTypingStop]);

  const handleSelectionChange = useCallback((e) => {
    if (!e?.selection) return;
    const s = e.selection;
    if (s.startLineNumber === s.endLineNumber && s.startColumn === s.endColumn) return;
    onSelectionChange?.({
      startLineNumber: s.startLineNumber,
      startColumn:    s.startColumn,
      endLineNumber:  s.endLineNumber,
      endColumn:      s.endColumn,
    });
  }, [onSelectionChange]);

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;

    const newDecorations = [];

    Object.entries(cursors).forEach(([sid, { username, color, position, selection }]) => {
      const safeId = sid.replace(/[^a-zA-Z0-9]/g, '');

      if (position) {
        const cls = `rc-cursor-${safeId}`;
        injectCursorStyle(cls, color, username);
        newDecorations.push({
          range: new monaco.Range(
            position.lineNumber, position.column,
            position.lineNumber, position.column,
          ),
          options: {
            className: cls,
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
            zIndex: 100,
          },
        });
      }

      if (selection) {
        const cls = `rc-sel-${safeId}`;
        injectSelectionStyle(cls, color);
        newDecorations.push({
          range: new monaco.Range(
            selection.startLineNumber, selection.startColumn,
            selection.endLineNumber,   selection.endColumn,
          ),
          options: {
            className: cls,
            stickiness: monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
          },
        });
      }
    });

    decorationIds.current = editor.deltaDecorations(decorationIds.current, newDecorations);
  }, [cursors]);

  function handleEditorDidMount(editor, monaco) {
    editorRef.current = editor;
    monacoRef.current = monaco;

    editor.onDidChangeCursorPosition(handleCursorChange);
    editor.onDidChangeCursorSelection(handleSelectionChange);

    editor.updateOptions({
      fontLigatures:              true,
      cursorBlinking:             'phase',
      smoothScrolling:            true,
      cursorSmoothCaretAnimation: 'on',
    });
  }

  return (
    <div className={styles.editorWrap}>
      <MonacoEditor
        height="100%"
        language={LANG_MAP[language] || 'javascript'}
        value={code}
        theme={theme === 'dark' ? 'vs-dark' : 'vs'}
        onChange={handleChange}
        onMount={handleEditorDidMount}
        options={{
          fontSize:               14,
          fontFamily:             "'JetBrains Mono', 'Fira Code', monospace",
          fontLigatures:          true,
          lineNumbers:            'on',
          minimap:                { enabled: true, scale: 1 },
          scrollBeyondLastLine:   false,
          wordWrap:               'on',
          tabSize:                2,
          automaticLayout:        true,
          padding:                { top: 16, bottom: 16 },
          scrollbar:              { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
          renderLineHighlight:    'gutter',
          bracketPairColorization:{ enabled: true },
          guides:                 { bracketPairs: true, indentation: true },
          quickSuggestions:       true,
          formatOnPaste:          true,
        }}
      />
    </div>
  );
}

const _injected = new Set();

function injectCursorStyle(cls, color, username) {
  if (_injected.has(cls)) return;
  _injected.add(cls);
  const el = document.createElement('style');
  el.textContent = `
    .${cls} {
      border-left: 2px solid ${color} !important;
      position: relative;
    }
    .${cls}::before {
      content: '${escapeCSSString(username)}';
      position: absolute;
      top: -18px;
      left: -2px;
      background: ${color};
      color: #000;
      font-size: 10px;
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 3px 3px 3px 0;
      white-space: nowrap;
      z-index: 999;
      pointer-events: none;
      line-height: 1.4;
    }
  `;
  document.head.appendChild(el);
}

function injectSelectionStyle(cls, color) {
  if (_injected.has(cls)) return;
  _injected.add(cls);
  const el = document.createElement('style');
  el.textContent = `.${cls} { background: ${hexToRgba(color, 0.22)} !important; }`;
  document.head.appendChild(el);
}

function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function escapeCSSString(str) {
  return String(str).replace(/['"\\<>]/g, '').slice(0, 16);
}
