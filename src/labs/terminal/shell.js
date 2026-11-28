// Basit Linux kabuk simülatörü: sanal dosya sistemi + komutlar + süreçler
export const HOME = '/home/ogrenci';
export const USER = 'ogrenci';
export const HOST = 'lab';

const dir = (children = {}, mode = '755') => ({ type: 'dir', mode, children });
const file = (content = '', mode = '644') => ({ type: 'file', mode, content });

export function defaultFs() {
  return dir({
    bin: dir({ ls: file('', '755'), cat: file('', '755'), bash: file('', '755') }),
    etc: dir({
      hostname: file('lab\n'),
      passwd: file('root:x:0:0:root:/root:/bin/bash\nogrenci:x:1000:1000:Ogrenci:/home/ogrenci:/bin/bash\n'),
      'os-release': file('NAME="LabLinux"\nVERSION="1.0"\n'),
    }),
    home: dir({
      ogrenci: dir({
        Belgeler: dir({
          'notlar.txt': file('Isletim sistemi: donanim ile kullanici arasindaki katman.\nCekirdek (kernel) kaynaklari yonetir.\nVize: 15 Aralik\n'),
          'odev1.c': file('#include <stdio.h>\nint main() {\n    printf("Merhaba\\n");\n    return 0;\n}\n'),
        }),
        Indirilenler: dir({
          'kurulum.sh': file('#!/bin/bash\necho "Kurulum basladi"\n', '644'),
          'resim.png': file('[ikili veri]'),
        }),
        Masaustu: dir({}),
        '.bashrc': file('# kabuk ayarlari\nalias ll="ls -l"\n'),
      }),
    }),
    tmp: dir({}, '777'),
    var: dir({ log: dir({ syslog: file('Nov 28 10:00 lab kernel: sistem basladi\nNov 28 10:01 lab sshd: baglanti kabul edildi\nNov 28 10:05 lab cron: gorev calisti\nNov 28 10:07 lab kernel: USB aygit takildi\n') }) }),
  });
}

export function defaultProcs() {
  return [
    { pid: 1, user: 'root', cpu: 0.0, mem: 0.4, cmd: 'systemd' },
    { pid: 412, user: 'root', cpu: 0.1, mem: 0.9, cmd: 'sshd' },
    { pid: 980, user: 'ogrenci', cpu: 0.0, mem: 0.6, cmd: 'bash' },
    { pid: 1204, user: 'ogrenci', cpu: 1.2, mem: 3.1, cmd: 'muzik_calar' },
    { pid: 1337, user: 'ogrenci', cpu: 98.7, mem: 41.5, cmd: 'donmus_program' },
  ];
}

export function createState(setup) {
  const s = { fs: defaultFs(), cwd: HOME, history: [], procs: defaultProcs(), nextPid: 2000 };
  if (setup) setup(s);
  return s;
}

// ---------- yol işlemleri ----------
export function normalize(path, cwd) {
  if (!path) return cwd;
  if (path === '~' || path.startsWith('~/')) path = HOME + path.slice(1);
  const parts = (path.startsWith('/') ? path : cwd + '/' + path).split('/');
  const out = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop();
    else out.push(p);
  }
  return '/' + out.join('/');
}

export function getNode(fs, abs) {
  if (abs === '/') return fs;
  let n = fs;
  for (const p of abs.split('/').filter(Boolean)) {
    if (!n || n.type !== 'dir') return null;
    n = n.children[p];
  }
  return n || null;
}

function parentOf(abs) {
  const i = abs.lastIndexOf('/');
  return { parent: i <= 0 ? '/' : abs.slice(0, i), name: abs.slice(i + 1) };
}

export function exists(state, path, type) {
  const n = getNode(state.fs, normalize(path, state.cwd));
  return !!n && (!type || n.type === type);
}

export function displayPath(abs) {
  if (abs === HOME) return '~';
  if (abs.startsWith(HOME + '/')) return '~' + abs.slice(HOME.length);
  return abs;
}

function modeStr(n) {
  const bits = n.mode.split('').map(Number);
  const rwx = (b) => (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-');
  return (n.type === 'dir' ? 'd' : '-') + bits.map(rwx).join('');
}

const clone = (o) => JSON.parse(JSON.stringify(o));

// ---------- komut satırı ayrıştırma ----------
function tokenize(line) {
  const toks = [];
  let cur = '', q = null, has = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === q) q = null;
      else cur += c;
    } else if (c === '"' || c === "'") {
      q = c; has = true;
    } else if (c === ' ' || c === '\t') {
      if (cur || has) toks.push(cur);
      cur = ''; has = false;
    } else if (c === '|' || c === '>') {
      if (cur || has) toks.push(cur);
      cur = ''; has = false;
      if (c === '>' && line[i + 1] === '>') { toks.push({ op: '>>' }); i++; }
      else toks.push({ op: c });
    } else cur += c;
  }
  if (cur || has) toks.push(cur);
  return toks;
}

function flagsAndArgs(args) {
  const flags = new Set(), rest = [];
  for (const a of args) {
    if (a.startsWith('-') && a.length > 1 && !/^-\d+$/.test(a)) a.slice(1).split('').forEach((f) => flags.add(f));
    else rest.push(a);
  }
  return { flags, rest };
}

export const MAN = {
  pwd: 'pwd — Bulunduğun dizinin tam yolunu yazar.',
  ls: 'ls [-l] [-a] [dizin] — Dizin içeriğini listeler. -l: ayrıntılı, -a: gizli dosyalar dahil.',
  cd: 'cd [dizin] — Dizin değiştirir. "cd .." üst dizin, "cd ~" ev dizini.',
  mkdir: 'mkdir [-p] ad — Yeni dizin oluşturur. -p: iç içe dizinleri birlikte oluşturur.',
  touch: 'touch dosya — Boş dosya oluşturur (varsa tarihini günceller).',
  cat: 'cat dosya — Dosyanın içeriğini ekrana yazar.',
  echo: 'echo metin [> dosya] — Metni yazar. > dosyaya yazar (üzerine), >> sonuna ekler.',
  cp: 'cp [-r] kaynak hedef — Dosya kopyalar. -r: dizinleri kopyalar.',
  mv: 'mv kaynak hedef — Taşır veya yeniden adlandırır.',
  rm: 'rm [-r] dosya — Siler. -r: dizini içindekilerle siler. Geri dönüşüm kutusu yok!',
  rmdir: 'rmdir dizin — Boş dizini siler.',
  chmod: 'chmod MOD dosya — İzinleri değiştirir. Örn: chmod 755 betik.sh (r=4, w=2, x=1).',
  ps: 'ps [aux] — Çalışan süreçleri listeler.',
  kill: 'kill PID — Süreci sonlandırır. kill -9 PID: zorla sonlandırır.',
  grep: 'grep kalıp [dosya] — Kalıbı içeren satırları bulur. Pipe ile: cat x | grep y',
  head: 'head [-n N] dosya — İlk N satırı gösterir (varsayılan 10).',
  tail: 'tail [-n N] dosya — Son N satırı gösterir.',
  wc: 'wc [-l] dosya — Satır, kelime, karakter sayar.',
  whoami: 'whoami — Oturumdaki kullanıcı adını yazar.',
  tree: 'tree [dizin] — Dizin ağacını gösterir.',
  history: 'history — Daha önce yazdığın komutları listeler.',
  clear: 'clear — Ekranı temizler.',
  uname: 'uname [-a] — Sistem bilgisini yazar.',
  date: 'date — Tarih ve saati yazar.',
  man: 'man komut — Komutun kısa açıklamasını gösterir.',
};

// ---------- komutlar ----------
function run(state, name, args, stdin) {
  const err = (m) => ({ out: m, ok: false });
  const ok = (m = '') => ({ out: m, ok: true });
  const R = (p) => normalize(p, state.cwd);
  const readFile = (p) => {
    const n = getNode(state.fs, R(p));
    if (!n) return { e: `${name}: ${p}: Böyle bir dosya ya da dizin yok` };
    if (n.type === 'dir') return { e: `${name}: ${p}: Bir dizin` };
    if (!(parseInt(n.mode[0]) & 4)) return { e: `${name}: ${p}: Erişim engellendi` };
    return { c: n.content };
  };
  const { flags, rest } = flagsAndArgs(args);

  switch (name) {
    case 'help':
      return ok('Kullanılabilir komutlar:\n  ' + Object.keys(MAN).join('  ') + '\nAyrıntı için: man <komut>');
    case 'man':
      if (!rest[0]) return err('Hangi komutun kılavuzunu istiyorsun? Örn: man ls');
      return MAN[rest[0]] ? ok(MAN[rest[0]]) : err(`${rest[0]} için kılavuz girdisi yok`);
    case 'pwd':
      return ok(state.cwd);
    case 'whoami':
      return ok(USER);
    case 'hostname':
      return ok(HOST);
    case 'date':
      return ok(new Date().toLocaleString('tr-TR'));
    case 'uname':
      return ok(flags.has('a') ? 'Linux lab 6.1.0-lab #1 SMP x86_64 GNU/Linux' : 'Linux');
    case 'clear':
      return { out: '', ok: true, clear: true };
    case 'history':
      return ok(state.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h.cmd}`).join('\n'));
    case 'cd': {
      const target = R(rest[0] || '~');
      const n = getNode(state.fs, target);
      if (!n) return err(`cd: ${rest[0]}: Böyle bir dosya ya da dizin yok`);
      if (n.type !== 'dir') return err(`cd: ${rest[0]}: Bir dizin değil`);
      state.cwd = target;
      return ok();
    }
    case 'ls': {
      const targets = rest.length ? rest : ['.'];
      const blocks = [];
      for (const t of targets) {
        const n = getNode(state.fs, R(t));
        if (!n) { blocks.push(`ls: '${t}' erişilemedi: Böyle bir dosya ya da dizin yok`); continue; }
        let entries = n.type === 'dir' ? Object.entries(n.children) : [[t.split('/').pop(), n]];
        if (!flags.has('a')) entries = entries.filter(([k]) => !k.startsWith('.'));
        entries.sort(([a], [b]) => a.localeCompare(b));
        const fmt = (k, c) => (c.type === 'dir' ? `\u0001${k}/\u0002` : c.mode.includes('7') || c.mode.includes('5') ? `\u0003${k}*\u0002` : k);
        let body;
        if (flags.has('l')) {
          body = [`toplam ${entries.length}`, ...entries.map(([k, c]) => `${modeStr(c)} 1 ${USER} ${USER} ${String(c.type === 'dir' ? 4096 : c.content.length).padStart(5)} Kas 28 10:00 ${fmt(k, c)}`)].join('\n');
        } else body = entries.map(([k, c]) => fmt(k, c)).join('  ');
        blocks.push(targets.length > 1 ? `${t}:\n${body}` : body);
      }
      return { out: blocks.join('\n\n'), ok: !blocks.some((b) => b.startsWith('ls: ')) };
    }
    case 'tree': {
      const start = R(rest[0] || '.');
      const n = getNode(state.fs, start);
      if (!n || n.type !== 'dir') return err(`tree: ${rest[0] || '.'}: dizin bulunamadı`);
      const lines = [rest[0] || '.'];
      let d = 0, f = 0;
      const walk = (node, pre) => {
        const ks = Object.keys(node.children).filter((k) => !k.startsWith('.')).sort();
        ks.forEach((k, i) => {
          const last = i === ks.length - 1, c = node.children[k];
          lines.push(pre + (last ? '└── ' : '├── ') + (c.type === 'dir' ? `\u0001${k}\u0002` : k));
          if (c.type === 'dir') { d++; walk(c, pre + (last ? '    ' : '│   ')); } else f++;
        });
      };
      walk(n, '');
      lines.push(`\n${d} dizin, ${f} dosya`);
      return ok(lines.join('\n'));
    }
    case 'mkdir': {
      if (!rest.length) return err('mkdir: eksik işlenen. Örn: mkdir odevler');
      for (const p of rest) {
        const abs = R(p);
        if (getNode(state.fs, abs)) return err(`mkdir: '${p}' dizini oluşturulamıyor: Dosya mevcut`);
        if (flags.has('p')) {
          let n = state.fs;
          for (const part of abs.split('/').filter(Boolean)) {
            if (!n.children[part]) n.children[part] = dir({});
            n = n.children[part];
            if (n.type !== 'dir') return err(`mkdir: '${p}': Bir dizin değil`);
          }
        } else {
          const { parent, name: nm } = parentOf(abs);
          const pn = getNode(state.fs, parent);
          if (!pn || pn.type !== 'dir') return err(`mkdir: '${p}' dizini oluşturulamıyor: Böyle bir dosya ya da dizin yok (iç içe için -p kullan)`);
          pn.children[nm] = dir({});
        }
      }
      return ok();
    }
    case 'rmdir': {
      for (const p of rest) {
        const abs = R(p), n = getNode(state.fs, abs);
        if (!n) return err(`rmdir: '${p}' kaldırılamadı: Böyle bir dosya ya da dizin yok`);
        if (n.type !== 'dir') return err(`rmdir: '${p}' kaldırılamadı: Bir dizin değil`);
        if (Object.keys(n.children).length) return err(`rmdir: '${p}' kaldırılamadı: Dizin boş değil (rm -r kullanabilirsin)`);
        const { parent, name: nm } = parentOf(abs);
        delete getNode(state.fs, parent).children[nm];
      }
      return ok();
    }
    case 'touch': {
      if (!rest.length) return err('touch: eksik dosya işleneni. Örn: touch not.txt');
      for (const p of rest) {
        const abs = R(p);
        if (getNode(state.fs, abs)) continue;
        const { parent, name: nm } = parentOf(abs);
        const pn = getNode(state.fs, parent);
        if (!pn || pn.type !== 'dir') return err(`touch: '${p}' oluşturulamıyor: Böyle bir dosya ya da dizin yok`);
        pn.children[nm] = file('');
      }
      return ok();
    }
    case 'cat': {
      if (!rest.length) return ok(stdin || '');
      const outs = [];
      for (const p of rest) {
        const r = readFile(p);
        if (r.e) return err(r.e);
        outs.push(r.c);
      }
      return ok(outs.join('').replace(/\n$/, ''));
    }
    case 'echo':
      return ok(args.join(' '));
    case 'rm': {
      if (!rest.length) return err('rm: eksik işlenen');
      for (const p of rest) {
        const abs = R(p), n = getNode(state.fs, abs);
        if (!n) { if (flags.has('f')) continue; return err(`rm: '${p}' silinemedi: Böyle bir dosya ya da dizin yok`); }
        if (n.type === 'dir' && !flags.has('r')) return err(`rm: '${p}' silinemedi: Bir dizin (dizin için rm -r kullan)`);
        if (abs === '/' || abs === HOME) return err(`rm: '${p}' üzerinde işlem yapmak tehlikeli, reddedildi`);
        const { parent, name: nm } = parentOf(abs);
        delete getNode(state.fs, parent).children[nm];
      }
      return ok();
    }
    case 'cp':
    case 'mv': {
      if (rest.length < 2) return err(`${name}: eksik hedef dosya işleneni. Örn: ${name} kaynak hedef`);
      const [src, dst] = rest;
      const sAbs = R(src), sn = getNode(state.fs, sAbs);
      if (!sn) return err(`${name}: '${src}' durumu alınamadı: Böyle bir dosya ya da dizin yok`);
      if (name === 'cp' && sn.type === 'dir' && !flags.has('r')) return err(`cp: -r belirtilmedi; '${src}' dizini atlanıyor`);
      let dAbs = R(dst);
      const dn = getNode(state.fs, dAbs);
      if (dn && dn.type === 'dir') dAbs = dAbs + '/' + parentOf(sAbs).name;
      const { parent, name: nm } = parentOf(dAbs);
      const pn = getNode(state.fs, parent);
      if (!pn || pn.type !== 'dir') return err(`${name}: '${dst}': Böyle bir dosya ya da dizin yok`);
      pn.children[nm] = clone(sn);
      if (name === 'mv') {
        const sp = parentOf(sAbs);
        if (sAbs !== dAbs) delete getNode(state.fs, sp.parent).children[sp.name];
      }
      return ok();
    }
    case 'chmod': {
      if (rest.length < 2) return err('chmod: eksik işlenen. Örn: chmod 755 betik.sh');
      const [m, ...files] = rest;
      let n0 = null;
      for (const p of files) {
        const n = getNode(state.fs, R(p));
        if (!n) return err(`chmod: '${p}' erişilemiyor: Böyle bir dosya ya da dizin yok`);
        n0 = n;
        if (/^[0-7]{3}$/.test(m)) n.mode = m;
        else if (/^[ugoa]*[+-][rwx]+$/.test(m)) {
          const [, who = 'a', op, perms] = m.match(/^([ugoa]*)([+-])([rwx]+)$/);
          const v = (perms.includes('r') ? 4 : 0) | (perms.includes('w') ? 2 : 0) | (perms.includes('x') ? 1 : 0);
          const idx = (who.includes('a') || !who ? [0, 1, 2] : []).concat(who.includes('u') ? [0] : [], who.includes('g') ? [1] : [], who.includes('o') ? [2] : []);
          const b = n.mode.split('').map(Number);
          for (const i of new Set(idx)) b[i] = op === '+' ? b[i] | v : b[i] & ~v;
          n.mode = b.join('');
        } else return err(`chmod: geçersiz kip: '${m}'`);
      }
      return ok(n0 ? '' : '');
    }
    case 'head':
    case 'tail': {
      let n = 10;
      const a = [...args];
      const ni = a.indexOf('-n');
      if (ni >= 0) { n = parseInt(a[ni + 1]) || 10; a.splice(ni, 2); }
      const fi = a.find((x) => /^-\d+$/.test(x));
      if (fi) { n = parseInt(fi.slice(1)); a.splice(a.indexOf(fi), 1); }
      let text = stdin || '';
      if (a[0]) { const r = readFile(a[0]); if (r.e) return err(r.e); text = r.c; }
      const lines = text.replace(/\n$/, '').split('\n');
      return ok((name === 'head' ? lines.slice(0, n) : lines.slice(-n)).join('\n'));
    }
    case 'wc': {
      let text = stdin || '';
      if (rest[0]) { const r = readFile(rest[0]); if (r.e) return err(r.e); text = r.c; }
      const l = (text.match(/\n/g) || []).length + (text && !text.endsWith('\n') ? 1 : 0);
      const w = text.split(/\s+/).filter(Boolean).length;
      if (flags.has('l')) return ok(`${l}${rest[0] ? ' ' + rest[0] : ''}`);
      return ok(`  ${l}  ${w} ${text.length}${rest[0] ? ' ' + rest[0] : ''}`);
    }
    case 'grep': {
      if (!rest[0]) return err('grep: kullanım: grep KALIP [DOSYA]');
      let text = stdin || '';
      if (rest[1]) { const r = readFile(rest[1]); if (r.e) return err(r.e); text = r.c; }
      const pat = flags.has('i') ? rest[0].toLowerCase() : rest[0];
      const lines = text.split('\n').filter((ln) => (flags.has('i') ? ln.toLowerCase() : ln).includes(pat) !== flags.has('v') && ln !== '');
      return { out: lines.join('\n'), ok: lines.length > 0 };
    }
    case 'ps':
    case 'top': {
      const list = state.procs;
      if (flags.has('a') || flags.has('u') || flags.has('x') || rest.includes('aux') || name === 'top') {
        return ok(['KULLANICI   PID  %CPU %MEM KOMUT', ...list.map((p) => `${p.user.padEnd(9)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(5)} ${p.mem.toFixed(1).padStart(4)} ${p.cmd}`)].join('\n'));
      }
      return ok(['  PID TTY      KOMUT', ...list.filter((p) => p.user === USER).map((p) => `${String(p.pid).padStart(5)} pts/0    ${p.cmd}`)].join('\n'));
    }
    case 'kill': {
      const pids = rest.filter((x) => /^\d+$/.test(x)).map(Number);
      if (!pids.length) return err('kill: kullanım: kill [-9] PID');
      for (const pid of pids) {
        const p = state.procs.find((x) => x.pid === pid);
        if (!p) return err(`kill: (${pid}) - Böyle bir süreç yok`);
        if (p.user !== USER) return err(`kill: (${pid}) - İşleme izin verilmedi (root sürecine dokunamazsın)`);
        if (p.cmd === 'bash') return err(`kill: (${pid}) - Kendi kabuğunu kapatmak istemezsin :)`);
        state.procs = state.procs.filter((x) => x.pid !== pid);
        state.killed = [...(state.killed || []), p.cmd];
      }
      return ok();
    }
    case 'sudo':
      return err('sudo: ogrenci kullanıcısının sudo yetkisi yok. Bu olay raporlanacak. (şaka :)');
    case 'exit':
      return ok('Laboratuvardan çıkış yok, çalışmaya devam! 💪');
    default:
      if (name.startsWith('./')) {
        const n = getNode(state.fs, R(name));
        if (!n) return err(`bash: ${name}: Böyle bir dosya ya da dizin yok`);
        if (!(parseInt(n.mode[0]) & 1)) return err(`bash: ${name}: Erişim engellendi (çalıştırma izni yok → chmod +x)`);
        const echoes = n.content.split('\n').filter((l) => l.startsWith('echo ')).map((l) => l.slice(5).replace(/^"|"$/g, ''));
        state.ran = [...(state.ran || []), R(name)];
        return ok(echoes.join('\n'));
      }
      return err(`${name}: komut bulunamadı (komut listesi için: help)`);
  }
}

// Bir satırı çalıştırır, state'i yerinde günceller.
export function execLine(state, line) {
  const trimmed = line.trim();
  if (!trimmed) return { out: '', ok: true };
  const toks = tokenize(trimmed);
  // yönlendirme
  let redirect = null;
  const ri = toks.findIndex((t) => typeof t === 'object' && (t.op === '>' || t.op === '>>'));
  if (ri >= 0) {
    redirect = { mode: toks[ri].op, target: toks[ri + 1] };
    toks.splice(ri);
  }
  // pipe
  const segs = [[]];
  for (const t of toks) {
    if (typeof t === 'object' && t.op === '|') segs.push([]);
    else segs[segs.length - 1].push(t);
  }
  let res = { out: '', ok: true }, stdin;
  for (const seg of segs) {
    if (!seg.length) { res = { out: 'bash: sözdizimi hatası: beklenmeyen | işareti', ok: false }; break; }
    let [name, ...args] = seg;
    if (name === 'll') { name = 'ls'; args = ['-l', ...args]; }
    res = run(state, name, args, stdin);
    if (res.clear) break;
    stdin = (res.out || '').replace(/[\u0001\u0002\u0003]/g, '') + '\n';
  }
  if (redirect && res.ok !== false) {
    if (!redirect.target || typeof redirect.target !== 'string') res = { out: 'bash: sözdizimi hatası: yönlendirme hedefi yok', ok: false };
    else {
      const abs = normalize(redirect.target, state.cwd);
      const { parent, name } = parentOf(abs);
      const pn = getNode(state.fs, parent);
      if (!pn || pn.type !== 'dir') res = { out: `bash: ${redirect.target}: Böyle bir dosya ya da dizin yok`, ok: false };
      else {
        const text = (res.out || '').replace(/[\u0001\u0002\u0003]/g, '') + '\n';
        const ex = pn.children[name];
        if (ex && ex.type === 'dir') res = { out: `bash: ${redirect.target}: Bir dizin`, ok: false };
        else {
          if (redirect.mode === '>>' && ex) ex.content += text;
          else pn.children[name] = { ...(ex || file('')), content: text };
          res = { out: '', ok: true };
        }
      }
    }
  }
  state.history.push({ cmd: trimmed, ok: res.ok !== false, out: res.out });
  return res;
}

export function complete(state, partial) {
  const words = partial.split(' ');
  const last = words[words.length - 1];
  if (words.length === 1) {
    const m = Object.keys(MAN).filter((k) => k.startsWith(last));
    return m.length === 1 ? m[0] + ' ' : null;
  }
  const slash = last.lastIndexOf('/');
  const base = slash >= 0 ? last.slice(0, slash + 1) : '';
  const pre = last.slice(slash + 1);
  const dn = getNode(state.fs, normalize(base || '.', state.cwd));
  if (!dn || dn.type !== 'dir') return null;
  const m = Object.keys(dn.children).filter((k) => k.startsWith(pre) && (pre.startsWith('.') || !k.startsWith('.')));
  if (m.length !== 1) return null;
  words[words.length - 1] = base + m[0] + (dn.children[m[0]].type === 'dir' ? '/' : ' ');
  return words.join(' ');
}

export function ran(state, re) {
  return state.history.some((h) => h.ok && (typeof re === 'string' ? h.cmd === re : re.test(h.cmd)));
}
