// Önizleme hesap sistemi: hesaplar bu tarayıcıda saklanır. Gerçek sürümde Supabase Auth'a taşınacak.
import { store } from './store.js';

const COLORS = ['#DCE6FF', '#FFE7CC', '#D9F5EC', '#FDE2E7', '#EAE3FF', '#D6F3FA'];

async function hash(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('derslab:' + text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 0;
    for (const ch of 'derslab:' + text) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return 'x' + h;
  }
}

const accounts = () => store.get('accounts', {});

export function makeHandle(name) {
  const map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', İ: 'i' };
  return (name.toLowerCase().replace(/[çğıöşüİ]/g, (c) => map[c] || c).replace(/[^a-z0-9]+/g, '').slice(0, 14) || 'ogrenci');
}

export function emailTaken(email) {
  return !!accounts()[email.trim().toLowerCase()];
}

export async function register({ name, email, password, deptId, bolum, sinif, ref }) {
  const all = accounts();
  const key = email.trim().toLowerCase();
  if (all[key]) throw new Error('Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.');
  const first = (name.split(' ')[0] || 'OGR').toUpperCase().replace(/[^A-ZÇĞİÖŞÜ]/g, '').slice(0, 6);
  const user = {
    email: key,
    name: name.trim(),
    handle: makeHandle(name) + Math.floor(10 + Math.random() * 89),
    deptId: deptId || null,
    bolum: bolum || '',
    sinif: sinif || '',
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    code: first + Math.floor(100 + Math.random() * 900),
    ref: ref ? ref.trim().toUpperCase() : null,
    plan: ref && ref.trim() ? { id: 'davet', name: 'Davet hediyesi', until: Date.now() + 7 * 864e5 } : null,
    createdAt: Date.now(),
  };
  all[key] = { ...user, pass: await hash(password) };
  store.set('accounts', all);
  return user;
}

export async function login(email, password) {
  const acc = accounts()[email.trim().toLowerCase()];
  if (!acc || acc.pass !== (await hash(password))) throw new Error('E-posta veya şifre hatalı.');
  if (acc.banned) throw new Error('Bu hesap askıya alınmış. Destek için bize yaz.');
  const { pass, ...user } = acc;
  return user;
}

export function saveUser(user) {
  const all = accounts();
  if (all[user.email]) {
    all[user.email] = { ...all[user.email], ...user };
    store.set('accounts', all);
  }
  return user;
}

// ---- ilerleme ve günlük seri (kullanıcıya özel) ----
export const dayKey = (d = new Date()) => {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

export function getActivity(email) {
  return store.get('act_' + email, { days: [], best: 0 });
}

export function touchToday(email) {
  const a = getActivity(email);
  const today = dayKey();
  if (!a.days.includes(today)) a.days = [...a.days, today].slice(-400);
  a.best = Math.max(a.best || 0, streakOf(a.days));
  store.set('act_' + email, a);
  return a;
}

export function streakOf(days) {
  const set = new Set(days);
  const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1); // bugün henüz çalışmadıysa dünden say
  let n = 0;
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
