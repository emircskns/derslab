import { useRef } from 'react';

// Hafif kod editörü: satır numarası, hata satırı vurgusu, Tab/otomatik girinti, Ctrl+Enter
export default function CodeEditor({ value, onChange, errorLine, onRun, lang = 'c', minLines = 12 }) {
  const ta = useRef(null);
  const gut = useRef(null);
  const lines = Math.max(value.split('\n').length, minLines);

  const insert = (text, selStart, selEnd) => {
    const el = ta.current;
    const v = el.value;
    const next = v.slice(0, selStart) + text + v.slice(selEnd);
    onChange(next);
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = selStart + text.length; });
  };

  const onKey = (e) => {
    const el = ta.current;
    const { selectionStart: s, selectionEnd: en, value: v } = el;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onRun?.(); return; }
    if (e.key === 'Tab') { e.preventDefault(); insert('    ', s, en); return; }
    if (e.key === 'Enter') {
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const indent = v.slice(lineStart, s).match(/^\s*/)[0];
      const extra = lang === 'c' && v[s - 1] === '{' ? '    ' : '';
      if (extra && v[s] === '}') { e.preventDefault(); insert('\n' + indent + extra + '\n' + indent, s, en); requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 1 + indent.length + extra.length; }); return; }
      e.preventDefault();
      insert('\n' + indent + extra, s, en);
    }
  };

  return (
    <div className="editor">
      <div className="gutter" ref={gut} aria-hidden>
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className={errorLine === i + 1 ? 'err' : undefined}>{i + 1}</div>
        ))}
      </div>
      <div className="ed-wrap">
        {errorLine ? <div className="err-band" style={{ top: (errorLine - 1) * 22 + 10 }} /> : null}
        <textarea
          ref={ta}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKey}
          onScroll={(e) => { if (gut.current) gut.current.scrollTop = e.target.scrollTop; }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          rows={lines}
          aria-label="Kod editörü"
        />
      </div>
    </div>
  );
}
