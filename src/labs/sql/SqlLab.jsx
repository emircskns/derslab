import { useEffect, useRef, useState } from 'react';
import CodeEditor from '../../components/CodeEditor.jsx';
import { createDb, schema, runSql, sameResult, scalar } from './db.js';

export default function SqlLab({ lesson, onPass }) {
  const db = useRef(null);
  const ref = useRef(null); // referans sonuçlar için temiz veritabanı
  const [ready, setReady] = useState(false);
  const [sql, setSql] = useState(lesson.starter || '');
  const [res, setRes] = useState(null);
  const [tables, setTables] = useState([]);
  const [open, setOpen] = useState({});

  useEffect(() => {
    let alive = true;
    Promise.all([createDb(), createDb()]).then(([a, b]) => {
      if (!alive) return;
      db.current = a; ref.current = b;
      setTables(schema(a));
      setOpen({ ogrenciler: true });
      setReady(true);
    });
    return () => { alive = false; };
  }, []);

  const evaluate = (last) => {
    const q = (s) => scalar(db.current, s);
    for (const t of lesson.tasks) {
      let pass = false;
      if (t.expect && last) {
        const r = runSql(ref.current, t.expect);
        pass = r.ok && sameResult(last, r.result, t.ordered);
      } else if (t.verify) pass = !!t.verify(q);
      if (pass) onPass?.(t.id);
    }
  };

  const run = () => {
    if (!ready || !sql.trim()) return;
    const r = runSql(db.current, sql);
    setRes(r);
    setTables(schema(db.current));
    if (r.ok) evaluate(r.result);
  };

  const reset = async () => {
    db.current = await createDb();
    setTables(schema(db.current));
    setRes({ ok: true, info: 'Veritabanı ilk haline döndü.' });
  };

  return (
    <div className="lab sql-lab">
      <div className="win-bar">
        <span className="dots" aria-hidden><i /><i /><i /></span>
        <span className="win-title">okul.db</span>
        <button className="ghost sm" onClick={reset} disabled={!ready}>Veritabanını sıfırla</button>
      </div>
      <div className="sql-body">
        <aside className="schema" aria-label="Tablolar">
          <div className="tree-head">Tablolar</div>
          {!ready && <div className="muted sm-pad">Veritabanı yükleniyor…</div>}
          {tables.map((t) => (
            <div key={t.name} className="tbl">
              <button className="tbl-name" onClick={() => setOpen((o) => ({ ...o, [t.name]: !o[t.name] }))} aria-expanded={!!open[t.name]}>
                <span>{open[t.name] ? '▾' : '▸'} {t.name}</span><small>{t.count} satır</small>
              </button>
              {open[t.name] && (
                <ul>
                  {t.cols.map((c) => <li key={c.name}><span>{c.name}</span><small>{c.type}</small></li>)}
                  <li><button className="link" onClick={() => setSql(`SELECT * FROM ${t.name};`)}>→ SELECT * FROM {t.name}</button></li>
                </ul>
              )}
            </div>
          ))}
        </aside>
        <div className="sql-main">
          <CodeEditor value={sql} onChange={setSql} onRun={run} lang="sql" minLines={5} />
          <div className="io-row">
            <span className="muted sm">Ctrl + Enter = Çalıştır</span>
            <div className="run-btns">
              <button className="btn primary" onClick={run} disabled={!ready}>▶ Çalıştır</button>
            </div>
          </div>
          <div className="console" aria-live="polite">
            {!res && <div className="muted">Sorgu sonucu burada tablo olarak görünecek.</div>}
            {res && !res.ok && (
              <div className="err-box"><strong>SQL hatası</strong><p>{res.error}</p><details><summary>Teknik mesaj</summary><code>{res.raw}</code></details></div>
            )}
            {res?.info && <div className="muted">{res.info}</div>}
            {res?.ok && !res.info && !res.result && <div className="ok-box">Komut çalıştı. {res.changed} satır etkilendi.</div>}
            {res?.ok && res.result && (
              <>
                <div className="console-label">{res.result.rows.length} satır</div>
                <div className="scroll">
                  <table className="res">
                    <thead><tr>{res.result.columns.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
                    <tbody>
                      {res.result.rows.slice(0, 200).map((r, i) => (
                        <tr key={i}>{r.map((v, j) => <td key={j} className={typeof v === 'number' ? 'num' : undefined}>{v == null ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : String(v)}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
