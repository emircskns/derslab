// Doğru akım devre çözücü (düğüm gerilimleri yöntemi / MNA, Norton eşdeğerleri ile)
export const COLS = 6;
export const ROWS = 5;
export const N = COLS * ROWS;
export const node = (c, r) => r * COLS + c;

export const BATTERY_V = 9;
export const BATTERY_R = 0.5;   // iç direnç
export const WIRE_R = 0.01;
export const LED_VF = 2;        // LED eşik gerilimi
export const LED_R = 20;        // LED iç direnci
export const LED_MAX = 0.03;    // 30 mA üstü LED yanar
export const SHORT_I = 2;       // 2 A üstü kısa devre
export const RESISTORS = [100, 220, 330, 470, 680, 1000, 2200, 10000];

function gauss(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]];
    [b[i], b[p]] = [b[p], b[i]];
    const d = A[i][i] || 1e-15;
    for (let k = i + 1; k < n; k++) {
      const f = A[k][i] / d;
      if (!f) continue;
      for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
      b[k] -= f * b[i];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / (A[i][i] || 1e-15);
  }
  return x;
}

export function solve(comps) {
  const active = comps.filter((c) => !(c.type === 'switch' && !c.closed));
  const batt = active.find((c) => c.type === 'battery');
  const gnd = batt ? batt.b : 0;
  const leds = active.filter((c) => c.type === 'led' && !c.burnt);
  const on = {};
  leds.forEach((l) => (on[l.id] = true));
  let V = new Array(N).fill(0);

  for (let iter = 0; iter < 40; iter++) {
    const G = Array.from({ length: N }, () => new Array(N).fill(0));
    const I = new Array(N).fill(0);
    const stamp = (a, b, g) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; };
    for (let k = 0; k < N; k++) G[k][k] += 1e-9;
    for (const c of active) {
      if (c.type === 'wire' || c.type === 'switch') stamp(c.a, c.b, 1 / WIRE_R);
      else if (c.type === 'resistor') stamp(c.a, c.b, 1 / c.value);
      else if (c.type === 'battery') {
        const g = 1 / BATTERY_R;
        stamp(c.a, c.b, g);
        I[c.a] += (c.value || BATTERY_V) * g;
        I[c.b] -= (c.value || BATTERY_V) * g;
      } else if (c.type === 'led' && !c.burnt) {
        if (on[c.id]) {
          const g = 1 / LED_R;
          stamp(c.a, c.b, g);
          I[c.a] += LED_VF * g;
          I[c.b] -= LED_VF * g;
        } else stamp(c.a, c.b, 1e-9);
      }
    }
    G[gnd] = new Array(N).fill(0);
    G[gnd][gnd] = 1;
    I[gnd] = 0;
    V = gauss(G, I);
    let changed = false;
    for (const l of leds) {
      const vd = V[l.a] - V[l.b];
      const now = on[l.id] ? (vd - LED_VF) / LED_R > 0 : vd > LED_VF;
      if (now !== on[l.id]) { on[l.id] = now; changed = true; }
    }
    if (!changed) break;
  }

  const current = {};
  for (const c of comps) {
    const vd = V[c.a] - V[c.b];
    let i = 0;
    if (c.type === 'switch' && !c.closed) i = 0;
    else if (c.type === 'wire' || c.type === 'switch') i = vd / WIRE_R;
    else if (c.type === 'resistor') i = vd / c.value;
    else if (c.type === 'battery') i = ((c.value || BATTERY_V) - vd) / BATTERY_R; // + uçtan dışarı verilen akım
    else if (c.type === 'led') i = !c.burnt && on[c.id] ? Math.max(0, (vd - LED_VF) / LED_R) : 0;
    current[c.id] = Math.abs(i) < 1e-7 ? 0 : i;
  }
  const battI = batt ? current[batt.id] : 0;
  return { V, current, on, short: !!batt && battI > SHORT_I, battI };
}

export const fmtI = (i) => {
  const a = Math.abs(i);
  if (a >= 1) return a.toFixed(2) + ' A';
  if (a >= 0.001) return (a * 1000).toFixed(1) + ' mA';
  if (a > 0) return (a * 1e6).toFixed(0) + ' µA';
  return '0 mA';
};
export const fmtR = (r) => (r >= 1000 ? r / 1000 + ' kΩ' : r + ' Ω');
