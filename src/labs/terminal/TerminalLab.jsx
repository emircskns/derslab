import { useEffect, useRef, useState } from 'react';
import { createState, execLine, complete, displayPath, getNode, HOME, USER, HOST } from './shell.js';

function Colored({ text }) {
  // \u0001 = dizin rengi, \u0003 = çalıştırılabilir rengi, \u0002 = renk sonu
  const parts = [];
  let cls = null, buf = '', k = 0;
  for (const ch of text) {
    if (ch === '\u0001' || ch === '\u0003' || ch === '\u0002') {
      if (buf) parts.push(<span key={k++} className={cls || undefined}>{buf}</span>);
      buf = '';
      cls = ch === '\u0001' ? 't-dir' : ch === '\u0003' ? 't-exe' : null;
    } else buf += ch;
  }
  if (buf) parts.push(<span key={k++} className={cls || undefined}>{buf}</span>);
  return <>{parts}</>;
}

function Tree({ node, name, path, cwd, depth = 0 }) {
  const kids = node.type === 'dir' ? Object.keys(node.children).filter((k) => !k.startsWith('.')).sort() : [];
  return (
    <div>
      <div className={'tree-row' + (path === cwd ? ' here' : '')} style={{ paddingLeft: depth * 12 }}>
        <span className={node.type === 'dir' ? 'ti-dir' : 'ti-file'} aria-hidden>{node.type === 'dir' ? '▸' : '·'}</span> {name}
      </div>
      {kids.map((k) => (
        <Tree key={k} node={node.children[k]} name={k} path={path + '/' + k} cwd={cwd} depth={depth + 1} />
      ))}
    </div>
  );
}

const CHIPS = ['ls', 'ls -l', 'cd ..', 'cd ~', 'pwd', 'clear', 'help'];

export default function TerminalLab({ lesson, onState }) {
  const st = useRef(null);
  if (!st.current) st.current = createState(lesson.setup);
  const [lines, setLines] = useState([
    { t: 'out', v: `LabLinux 1.0 — ${lesson.title}\nKomut listesi için "help" yaz. Sıradaki görev üstteki kutuda.` },
  ]);
  const [input, setInput] = useState('');
  const [hIdx, setHIdx] = useState(-1);
  const [showTree, setShowTree] = useState(() => typeof window === 'undefined' || window.innerWidth > 600);
  const [, force] = useState(0);
  const endRef = useRef(null);
  const inRef = useRef(null);

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [lines]);

  const prompt = () => `${USER}@${HOST}:${displayPath(st.current.cwd)}$`;

  const submit = (cmd) => {
    const p = prompt();
    const res = execLine(st.current, cmd);
    if (res.clear) setLines([]);
    else setLines((l) => [...l, { t: 'cmd', p, v: cmd }, ...(res.out ? [{ t: res.ok ? 'out' : 'err', v: res.out }] : [])]);
    setInput('');
    setHIdx(-1);
    force((x) => x + 1);
    onState?.(st.current);
  };

  const onKey = (e) => {
    const hist = st.current.history;
    if (e.key === 'Enter') { e.preventDefault(); submit(input); }
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hist.length) return;
      const i = hIdx < 0 ? hist.length - 1 : Math.max(0, hIdx - 1);
      setHIdx(i); setInput(hist[i].cmd);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (hIdx < 0) return;
      const i = hIdx + 1;
      if (i >= hist.length) { setHIdx(-1); setInput(''); } else { setHIdx(i); setInput(hist[i].cmd); }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const c = complete(st.current, input);
      if (c) setInput(c);
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLines([]); }
  };

  const reset = () => {
    st.current = createState(lesson.setup);
    setLines([{ t: 'out', v: 'Ortam sıfırlandı. Dosya sistemi ilk haline döndü.' }]);
    force((x) => x + 1);
  };

  const home = getNode(st.current.fs, HOME);

  return (
    <div className="lab term-lab">
      <div className="win-bar">
        <span className="dots" aria-hidden><i /><i /><i /></span>
        <span className="win-title">{prompt().slice(0, -1)}</span>
        <button className="ghost sm" onClick={() => setShowTree((v) => !v)}>{showTree ? 'Ağacı gizle' : 'Dosya ağacı'}</button>
        <button className="ghost sm" onClick={reset}>Sıfırla</button>
      </div>
      <div className={'term-body' + (showTree ? ' with-tree' : '')}>
        {showTree && (
          <aside className="file-tree" aria-label="Dosya ağacı">
            <div className="tree-head">~ ev dizini</div>
            <Tree node={home} name="ogrenci" path={HOME} cwd={st.current.cwd} />
          </aside>
        )}
        <div className="term-screen" onClick={() => inRef.current?.focus()}>
          {lines.map((l, i) =>
            l.t === 'cmd' ? (
              <div key={i} className="t-line"><span className="t-prompt">{l.p}</span> {l.v}</div>
            ) : (
              <pre key={i} className={'t-out' + (l.t === 'err' ? ' t-err' : '')}><Colored text={l.v} /></pre>
            ),
          )}
          <div className="t-line t-input">
            <span className="t-prompt">{prompt()}</span>
            <input
              ref={inRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              aria-label="Komut"
              enterKeyHint="send"
            />
          </div>
          <div ref={endRef} />
        </div>
      </div>
      <div className="chips">
        {CHIPS.map((c) => (
          <button key={c} className="chip" onClick={() => submit(c)}>{c}</button>
        ))}
        <button className="chip" onClick={() => { const c = complete(st.current, input); if (c) setInput(c); inRef.current?.focus(); }}>Tab ⇥</button>
      </div>
    </div>
  );
}
