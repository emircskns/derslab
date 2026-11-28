import { useEffect, useState } from 'react';
import CodeEditor from '../../components/CodeEditor.jsx';
import { runC, runTests } from './runner.js';

export default function CLab({ lesson, activeTask, onPass, onNext }) {
  const task = activeTask || lesson.tasks[0];
  const [codes, setCodes] = useState({});
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null); // {kind:'run'|'test', ...}
  const [busy, setBusy] = useState(false);

  const code = codes[task.id] ?? task.starter ?? lesson.starter ?? '';
  const setCode = (v) => setCodes((c) => ({ ...c, [task.id]: v }));

  useEffect(() => {
    setInput(task.tests?.[0]?.input || '');
    setResult(null);
  }, [task.id]);

  const run = () => {
    setBusy(true);
    setTimeout(() => {
      const r = runC(code, input);
      setResult({ kind: 'run', ...r });
      setBusy(false);
    }, 10);
  };

  const check = () => {
    setBusy(true);
    setTimeout(() => {
      const rs = runTests(code, task.tests || []);
      const all = rs.every((r) => r.pass);
      setResult({ kind: 'test', tests: rs, all });
      setBusy(false);
      if (all) onPass?.(task.id);
    }, 10);
  };

  const reset = () => { setCodes((c) => { const n = { ...c }; delete n[task.id]; return n; }); setResult(null); };

  const err = result?.kind === 'run' ? result.error : result?.tests?.find((t) => t.error)?.error;

  return (
    <div className="lab c-lab">
      <div className="win-bar">
        <span className="dots" aria-hidden><i /><i /><i /></span>
        <span className="win-title">main.c</span>
        <button className="ghost sm" onClick={reset}>Başa al</button>
      </div>
      <CodeEditor value={code} onChange={setCode} errorLine={err?.line} onRun={run} />
      <div className="io-row">
        <label className="stdin">
          <span>Girdi (scanf için)</span>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="örn: 3 4" spellCheck={false} autoCapitalize="off" />
        </label>
        <div className="run-btns">
          <button className="btn" onClick={run} disabled={busy}>▶ Çalıştır</button>
          <button className="btn primary" onClick={check} disabled={busy}>✓ Görevi kontrol et</button>
        </div>
      </div>
      <div className="console" aria-live="polite">
        {busy && <div className="muted">Çalışıyor…</div>}
        {!busy && !result && <div className="muted">Çıktı burada görünecek. Kısayol: Ctrl + Enter = Çalıştır</div>}
        {!busy && err && (
          <div className="err-box">
            <strong>{err.line ? `Hata · satır ${err.line}` : 'Hata'}</strong>
            <p>{err.text}</p>
            <details><summary>Teknik mesaj</summary><code>{err.raw}</code></details>
          </div>
        )}
        {!busy && result?.kind === 'run' && (
          <>
            <div className="console-label">Çıktı</div>
            <pre className="out">{result.output || (result.ok ? '(çıktı yok)' : '')}</pre>
          </>
        )}
        {!busy && result?.kind === 'test' && (
          <div className="tests">
            <div className={'test-sum ' + (result.all ? 'ok' : 'bad')}>
              {result.all ? 'Tüm testler geçti, görev tamam! 🎉' : `${result.tests.filter((t) => t.pass).length}/${result.tests.length} test geçti`}
              {result.all && onNext && <button className="btn sm primary next-btn" onClick={onNext}>Sonraki görev →</button>}
            </div>
            {result.tests.map((t, i) => (
              <div key={i} className={'test ' + (t.pass ? 'ok' : 'bad')}>
                <div className="test-h">{t.pass ? '✓' : '✗'} Test {i + 1}{t.input ? <> · girdi: <code>{t.input}</code></> : null}</div>
                {!t.pass && !t.error && (
                  <div className="diff">
                    <div><span>Beklenen</span><pre>{t.expected}</pre></div>
                    <div><span>Senin çıktın</span><pre>{t.got || '(boş)'}</pre></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
