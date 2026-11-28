import * as JSCPPmod from 'JSCPP';

const JSCPP = (JSCPPmod.default && JSCPPmod.default.run ? JSCPPmod.default : JSCPPmod.default?.default) || JSCPPmod;

const KNOWN = ['printf', 'scanf', 'strlen', 'strcpy', 'strcmp', 'strcat', 'puts', 'gets', 'getchar', 'putchar', 'sqrt', 'pow', 'abs', 'rand', 'srand', 'malloc', 'free', 'main', 'return', 'while', 'for', 'int', 'float', 'double', 'char'];
const HEADER = { printf: 'stdio.h', scanf: 'stdio.h', puts: 'stdio.h', getchar: 'stdio.h', putchar: 'stdio.h', strlen: 'string.h', strcpy: 'string.h', strcmp: 'string.h', strcat: 'string.h', sqrt: 'math.h', pow: 'math.h', abs: 'stdlib.h', rand: 'stdlib.h', srand: 'stdlib.h', malloc: 'stdlib.h', free: 'stdlib.h' };

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

// JSCPP'nin desteklemediği uzunluk belirteçlerini (%lf, %ld, %lu, %u) uyarlar
function prepare(code) {
  return code.replace(/%(-?\d*(?:\.\d+)?)(?:ll|l|h)?([fdiu])/g, (m, w, t) => `%${w}${t === 'u' ? 'd' : t}`);
}

export function explain(raw, code, declared = []) {
  const msg = String(raw || '');
  const lines = code.split('\n');
  let m;
  if ((m = msg.match(/Parsing Failure:\s*\nline (\d+) \(column (\d+)\)/))) {
    const line = +m[1], col = +m[2];
    const src = lines[line - 1] || '';
    const ch = src[col - 1];
    const expected = msg.slice(msg.indexOf('Expected'));
    const atEnd = line >= lines.length - 1 && !lines.slice(line).some((l) => l.trim()) && col > src.trimEnd().length;
    if (atEnd) return { line, text: 'Kod beklenmedik şekilde bitti. Büyük ihtimalle kapanmamış bir süslü parantez } var. Her { için bir } olmalı.' };
    if (ch === ';' && expected.includes('")"')) return { line, text: `Satır ${line}: Parantez kapatılmamış. ";" işaretinden önce ")" bekleniyordu.` };
    if (expected.includes('";"')) {
      const prev = line > 1 ? line - 1 : line;
      const target = col <= (src.length - src.trimStart().length) + 1 ? prev : line;
      return { line: target, text: `Satır ${target}: Noktalı virgül (;) eksik gibi görünüyor. C'de her komut ; ile biter.` };
    }
    return { line, text: `Satır ${line}, sütun ${col}: Sözdizimi hatası. Bu noktada yazım kurallarına uymayan bir şey var (eksik parantez, tırnak veya yanlış yazılmış bir kelime).` };
  }
  if ((m = msg.match(/^(\d+):(\d+) variable (\w+) does not exist/))) {
    const [, line, , name] = m;
    if (HEADER[name]) return { line: +line, text: `Satır ${line}: "${name}" tanınmıyor. Dosyanın en başına #include <${HEADER[name]}> eklemeyi unuttun.` };
    const cand = [...KNOWN, ...declared].map((k) => [k, lev(k, name)]).sort((a, b) => a[1] - b[1])[0];
    const sug = cand && cand[1] <= 2 && cand[0] !== name ? ` "${cand[0]}" mı demek istedin?` : '';
    return { line: +line, text: `Satır ${line}: "${name}" tanımlanmamış.${sug} Değişkeni kullanmadan önce tanımlamalısın (örn: int ${name};).` };
  }
  if ((m = msg.match(/^(\d+):\d+ overflow of (-?Infinity|NaN)/))) return { line: +m[1], text: `Satır ${m[1]}: Sıfıra bölme! Bir sayıyı 0'a bölemezsin. Bölmeden önce paydanın 0 olup olmadığını if ile kontrol et.` };
  if ((m = msg.match(/^(\d+):\d+ index out of bound (-?\d+) >= (\d+)/))) return { line: +m[1], text: `Satır ${m[1]}: Dizi sınırı aşıldı. ${m[3]} elemanlı dizide geçerli indeksler 0 ile ${+m[3] - 1} arasıdır, sen ${m[2]}. elemana erişmeye çalıştın.` };
  if (/method main is not defined/.test(msg)) return { line: null, text: 'main fonksiyonu bulunamadı. Her C programı int main() { ... } ile başlar.' };
  if ((m = msg.match(/cannot find library: (\S+)/))) return { line: 1, text: `"${m[1]}" diye bir kütüphane yok. Yazımını kontrol et (örn: stdio.h, string.h, math.h).` };
  if ((m = msg.match(/^(\d+):\d+ cast failed from type (\S+) to (\S+)/))) return { line: +m[1], text: `Satır ${m[1]}: Tür uyuşmazlığı. ${m[2]} türündeki değer ${m[3]} türüne atanamaz. Değişkenin türünü kontrol et.` };
  if ((m = msg.match(/got (\d+) printf arguments, insufficient/))) return { line: null, text: `printf içindeki % belirteci sayısı ile verdiğin değişken sayısı uyuşmuyor. Her %d, %f, %s için virgülden sonra bir değer olmalı.` };
  if (/Time limit exceeded/.test(msg)) return { line: null, text: 'Program çok uzun sürdü, büyük ihtimalle sonsuz döngü var. Döngü koşulunun bir gün yanlış olacağından ve sayacı artırdığından emin ol.' };
  if ((m = msg.match(/^(\d+):(\d+) (.*)/))) return { line: +m[1], text: `Satır ${m[1]}: Çalışma hatası: ${m[3]}` };
  return { line: null, text: msg };
}

export function runC(code, input = '', timeout = 1500) {
  let output = '';
  const declared = [...code.matchAll(/\b(?:int|float|double|char|long)\s+\*?(\w+)/g)].map((x) => x[1]);
  try {
    const exitCode = JSCPP.run(prepare(code), input, { stdio: { write: (s) => { output += s; if (output.length > 20000) throw new Error('Çok fazla çıktı (20.000 karakter sınırı). Sonsuz döngü olabilir.'); } }, maxTimeout: timeout });
    return { ok: true, output, exitCode };
  } catch (e) {
    const raw = e && e.message ? e.message : String(e);
    return { ok: false, output, error: { raw, ...explain(raw, code, declared) } };
  }
}

const norm = (s) => s.replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').trim();

export function runTests(code, tests) {
  return tests.map((t) => {
    const r = runC(code, t.input || '');
    const pass = r.ok && (t.match ? t.match(r.output) : norm(r.output) === norm(t.expected));
    return { ...t, pass, got: r.output, error: r.error };
  });
}
