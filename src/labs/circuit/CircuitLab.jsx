import { useEffect, useMemo, useRef, useState } from 'react';
import { COLS, ROWS, solve, fmtI, fmtR, RESISTORS, LED_MAX, BATTERY_V } from './solver.js';

const SP = 80, PAD = 40;
const W = PAD * 2 + SP * (COLS - 1), H = PAD * 2 + SP * (ROWS - 1);
const pos = (id) => ({ x: PAD + (id % COLS) * SP, y: PAD + Math.floor(id / COLS) * SP });
const edgeKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const adjacent = (a, b) => {
  const ca = a % COLS, ra = Math.floor(a / COLS), cb = b % COLS, rb = Math.floor(b / COLS);
  return Math.abs(ca - cb) + Math.abs(ra - rb) === 1;
};

const TOOLS = [
  { id: 'wire', label: 'Kablo' },
  { id: 'resistor', label: 'Direnç' },
  { id: 'led', label: 'LED' },
  { id: 'battery', label: 'Pil' },
  { id: 'switch', label: 'Anahtar' },
  { id: 'select', label: 'Seç / ölç' },
  { id: 'delete', label: 'Sil' },
];
const NAMES = { wire: 'Kablo', resistor: 'Direnç', led: 'LED', battery: 'Pil (9 V)', switch: 'Anahtar' };

let uid = 1;
const withIds = (cs) => (cs || []).map((c) => ({ ...c, id: c.id || 'c' + uid++ }));

function Part({ c, sol, selected, onTap }) {
  const A = pos(c.a), B = pos(c.b);
  const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
  const ang = (Math.atan2(B.y - A.y, B.x - A.x) * 180) / Math.PI;
  const i = sol.current[c.id] || 0;
  const flowing = Math.abs(i) > 1e-5;
  const ledOn = c.type === 'led' && !c.burnt && sol.on[c.id] && i > 0;
  const glow = ledOn ? Math.min(1, i / 0.02) : 0;
  const vertical = Math.abs(ang) === 90;
  const lab = vertical ? { x: mx + 24, y: my + 4, anchor: 'start' } : { x: mx, y: my - 20, anchor: 'middle' };
  let label = null;
  if (c.type === 'resistor') label = fmtR(c.value);
  if (c.type === 'battery') label = `${c.value || BATTERY_V} V`;
  if (c.type === 'led' && c.burnt) label = 'yandı!';
  return (
    <g className={'part' + (selected ? ' sel' : '') + (flowing ? ' flow' : '')} onClick={(e) => { e.stopPropagation(); onTap(c); }}>
      <g transform={`translate(${mx} ${my}) rotate(${ang})`}>
        <rect x={-30} y={-16} width={60} height={32} fill="transparent" className="hit" />
        {c.type === 'wire' && <line x1={-40} y1={0} x2={40} y2={0} className="wire" />}
        {c.type === 'resistor' && (
          <>
            <line x1={-40} y1={0} x2={-20} y2={0} className="wire" />
            <polyline points="-20,0 -16,-9 -9,9 -2,-9 5,9 12,-9 16,0 20,0" className="zig" />
            <line x1={20} y1={0} x2={40} y2={0} className="wire" />
          </>
        )}
        {c.type === 'battery' && (
          <>
            <line x1={-40} y1={0} x2={-6} y2={0} className="wire" />
            <line x1={-6} y1={-16} x2={-6} y2={16} className="plate long" />
            <line x1={6} y1={-9} x2={6} y2={9} className="plate" />
            <line x1={6} y1={0} x2={40} y2={0} className="wire" />
          </>
        )}
        {c.type === 'switch' && (
          <>
            <line x1={-40} y1={0} x2={-16} y2={0} className="wire" />
            <circle cx={-16} cy={0} r={3.5} className="pin" />
            <circle cx={16} cy={0} r={3.5} className="pin" />
            <line x1={-16} y1={0} x2={c.closed ? 16 : 12} y2={c.closed ? 0 : -16} className="lever" />
            <line x1={16} y1={0} x2={40} y2={0} className="wire" />
          </>
        )}
        {c.type === 'led' && (
          <>
            <line x1={-40} y1={0} x2={-10} y2={0} className="wire" />
            {ledOn && <circle cx={0} cy={0} r={14 + glow * 10} className="glow" style={{ opacity: 0.25 + glow * 0.6 }} />}
            <polygon points="-10,-11 -10,11 9,0" className={'led-body' + (ledOn ? ' on' : '') + (c.burnt ? ' burnt' : '')} />
            <line x1={10} y1={-11} x2={10} y2={11} className="plate" />
            <line x1={10} y1={0} x2={40} y2={0} className="wire" />
          </>
        )}
      </g>
      {c.type === 'battery' && (() => { const p = { x: A.x + (B.x - A.x) * 0.3, y: A.y + (B.y - A.y) * 0.3 }; return <text x={p.x + (vertical ? -18 : 0)} y={p.y + (vertical ? 4 : -14)} className="plus" textAnchor="middle">+</text>; })()}
      {label && <text x={lab.x} y={lab.y} textAnchor={lab.anchor} className={'plabel' + (c.burnt ? ' bad' : '')}>{label}</text>}
    </g>
  );
}

export default function CircuitLab({ lesson, onState }) {
  const [comps, setComps] = useState(() => withIds(lesson.initial));
  const [tool, setTool] = useState('wire');
  const [rVal, setRVal] = useState(1000);
  const [pending, setPending] = useState(null);
  const [selId, setSelId] = useState(null);
  const [toast, setToast] = useState('');
  const burntRef = useRef(0);

  // Çöz, 30 mA'yı aşan LED'leri yak, tekrar çöz
  const sol = useMemo(() => solve(comps), [comps]);
  useEffect(() => {
    const over = comps.filter((c) => c.type === 'led' && !c.burnt && (sol.current[c.id] || 0) > LED_MAX);
    if (over.length) {
      burntRef.current += over.length;
      setToast('LED aşırı akımdan yandı! Devreye direnç eklemen gerekiyordu.');
      setComps((cs) => cs.map((c) => (over.some((o) => o.id === c.id) ? { ...c, burnt: true } : c)));
      return;
    }
    onState?.({ comps, sol, burnt: burntRef.current });
  }, [sol]); // eslint-disable-line

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  const tapNode = (id) => {
    if (tool === 'select' || tool === 'delete') return;
    if (pending == null) { setPending(id); return; }
    if (pending === id) { setPending(null); return; }
    if (!adjacent(pending, id)) { setPending(id); return; }
    const key = edgeKey(pending, id);
    const part = { id: 'c' + uid++, type: tool, a: pending, b: id };
    if (tool === 'resistor') part.value = rVal;
    if (tool === 'battery') part.value = BATTERY_V;
    if (tool === 'switch') part.closed = false;
    setComps((cs) => [...cs.filter((c) => edgeKey(c.a, c.b) !== key && !(tool === 'battery' && c.type === 'battery')), part]);
    if (tool === 'battery' && comps.some((c) => c.type === 'battery')) setToast('Bu tahtada tek pil olabilir; eski pil kaldırıldı.');
    setSelId(part.id);
    setPending(id); // zincir halinde çizmeye devam
  };

  const tapPart = (c) => {
    if (tool === 'delete') { setComps((cs) => cs.filter((x) => x.id !== c.id)); setSelId(null); return; }
    if (c.type === 'switch') setComps((cs) => cs.map((x) => (x.id === c.id ? { ...x, closed: !x.closed } : x)));
    setSelId(c.id);
    setPending(null);
  };

  const sel = comps.find((c) => c.id === selId);
  const update = (patch) => setComps((cs) => cs.map((c) => (c.id === selId ? { ...c, ...patch } : c)));
  const flip = () => update({ a: sel.b, b: sel.a });

  const anyOn = comps.some((c) => c.type === 'led' && sol.on[c.id] && (sol.current[c.id] || 0) > 0 && !c.burnt);
  const hasBatt = comps.some((c) => c.type === 'battery');
  const status = sol.short
    ? { cls: 'bad', t: `Kısa devre! Pilden ${fmtI(sol.battI)} çekiliyor, pil ısınır. Akımı sınırlayan bir eleman yok.` }
    : !hasBatt ? { cls: '', t: 'Tahtada pil yok. Önce bir pil yerleştir.' }
    : sol.battI < 1e-5 ? { cls: '', t: 'Devre açık: akım akmıyor. Kapalı bir döngü oluşmalı.' }
    : { cls: anyOn ? 'ok' : '', t: `Devreden ${fmtI(sol.battI)} akım geçiyor.${anyOn ? ' LED yanıyor.' : ''}` };

  return (
    <div className="lab circuit-lab">
      <div className="win-bar">
        <span className="dots" aria-hidden><i /><i /><i /></span>
        <span className="win-title">devre tahtası</span>
        <button className="ghost sm" onClick={() => { setComps(withIds(lesson.initial)); setSelId(null); setPending(null); }}>Sıfırla</button>
      </div>
      <div className="tools" role="toolbar" aria-label="Elemanlar">
        {TOOLS.map((t) => (
          <button key={t.id} className={'tool' + (tool === t.id ? ' on' : '')} onClick={() => { setTool(t.id); setPending(null); }} aria-pressed={tool === t.id}>{t.label}</button>
        ))}
        {tool === 'resistor' && (
          <select value={rVal} onChange={(e) => setRVal(+e.target.value)} aria-label="Direnç değeri">
            {RESISTORS.map((r) => <option key={r} value={r}>{fmtR(r)}</option>)}
          </select>
        )}
      </div>
      <div className="board">
        <svg viewBox={`0 0 ${W} ${H}`} onClick={() => setPending(null)} role="img" aria-label="Devre tahtası">
          {Array.from({ length: COLS * ROWS }, (_, id) => {
            const p = pos(id);
            return <circle key={'h' + id} cx={p.x} cy={p.y} r={3} className="hole" />;
          })}
          {comps.map((c) => <Part key={c.id} c={c} sol={sol} selected={c.id === selId} onTap={tapPart} />)}
          {tool !== 'select' && tool !== 'delete' && Array.from({ length: COLS * ROWS }, (_, id) => {
            const p = pos(id);
            const cand = pending != null && adjacent(pending, id);
            return (
              <g key={'n' + id} onClick={(e) => { e.stopPropagation(); tapNode(id); }} className="node-hit">
                <circle cx={p.x} cy={p.y} r={18} fill="transparent" />
                <circle cx={p.x} cy={p.y} r={pending === id ? 9 : cand ? 7 : 5} className={'node' + (pending === id ? ' pend' : cand ? ' cand' : '')} />
              </g>
            );
          })}
        </svg>
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
      <div className={'circ-status ' + status.cls} aria-live="polite">{status.t}</div>
      <div className="circ-help muted">
        {tool === 'select' ? 'Bir elemana dokun: akım ve gerilimini gör. Anahtara dokununca açılır/kapanır.'
          : tool === 'delete' ? 'Silmek istediğin elemana dokun.'
          : `İki komşu noktaya sırayla dokunarak ${NAMES[tool].toLowerCase()} yerleştir.${tool === 'led' ? ' LED ilk dokunduğun noktadan (+, anot) ikinciye (−, katot) doğru yerleşir.' : ''}${tool === 'battery' ? ' İlk dokunduğun nokta + uç olur.' : ''}`}
      </div>
      {sel && (
        <div className="meter">
          <div className="meter-h"><strong>{NAMES[sel.type]}</strong>{sel.type === 'led' && <span className={sel.burnt ? 'bad' : sol.on[sel.id] && sol.current[sel.id] > 0 ? 'ok' : 'muted'}>{sel.burnt ? 'yanmış' : sol.on[sel.id] && sol.current[sel.id] > 0 ? 'yanıyor' : 'sönük'}</span>}</div>
          <div className="meter-v">
            <div><span>Akım</span><b>{fmtI(sol.current[sel.id] || 0)}</b></div>
            <div><span>Gerilim</span><b>{Math.abs(sol.V[sel.a] - sol.V[sel.b]).toFixed(2)} V</b></div>
            <div><span>Güç</span><b>{(Math.abs((sol.V[sel.a] - sol.V[sel.b]) * (sol.current[sel.id] || 0)) * 1000).toFixed(1)} mW</b></div>
          </div>
          <div className="meter-a">
            {sel.type === 'resistor' && (
              <label>Değer <select value={sel.value} onChange={(e) => update({ value: +e.target.value })}>{RESISTORS.map((r) => <option key={r} value={r}>{fmtR(r)}</option>)}</select></label>
            )}
            {(sel.type === 'led' || sel.type === 'battery') && <button className="btn sm" onClick={flip}>Yönünü çevir</button>}
            {sel.type === 'led' && sel.burnt && <button className="btn sm" onClick={() => update({ burnt: false })}>Yeni LED tak</button>}
            {sel.type === 'switch' && <button className="btn sm" onClick={() => update({ closed: !sel.closed })}>{sel.closed ? 'Aç' : 'Kapat'}</button>}
            <button className="btn sm ghost-b" onClick={() => { setComps((cs) => cs.filter((x) => x.id !== sel.id)); setSelId(null); }}>Sil</button>
          </div>
        </div>
      )}
    </div>
  );
}
