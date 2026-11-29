// İstemci tarafı spam ve kötüye kullanım önlemleri.
// Not: Sunucu (Supabase) bağlanınca aynı kurallar sunucuda da uygulanmalı; istemci tarafı tek başına yeterli değildir.
import { store } from './store.js';

// Formun açılış zamanı: botlar formu insanüstü hızda gönderir
export function formTimer() {
  const started = Date.now();
  return { tooFast: (ms = 1500) => Date.now() - started < ms };
}

// Honeypot: görünmez alan doluysa gönderen bottur
export const isBot = (honeypotValue) => !!(honeypotValue && honeypotValue.trim());

// Basit hız sınırlayıcı: key başına zaman penceresinde en fazla N işlem
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const list = (store.get('rl_' + key, []) || []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    const wait = Math.ceil((windowMs - (now - list[0])) / 1000);
    return { ok: false, wait };
  }
  list.push(now);
  store.set('rl_' + key, list);
  return { ok: true };
}

// Hatalı giriş kilidi: 5 hatalı denemeden sonra belirli süre kilitle
export function lockState(key) {
  const s = store.get('lock_' + key, { fails: 0, until: 0 });
  return { locked: s.until > Date.now(), wait: Math.ceil((s.until - Date.now()) / 1000), fails: s.fails };
}
export function registerFail(key, max = 5, lockMs = 2 * 60 * 1000) {
  const s = store.get('lock_' + key, { fails: 0, until: 0 });
  s.fails += 1;
  if (s.fails >= max) { s.until = Date.now() + lockMs; s.fails = 0; }
  store.set('lock_' + key, s);
  return s;
}
export function clearFails(key) { store.set('lock_' + key, { fails: 0, until: 0 }); }

// Metin içeriği kontrolü (topluluk vb.)
export function checkText(text, { min = 2, max = 280, maxLinks = 1 } = {}) {
  const t = (text || '').trim();
  if (t.length < min) return 'Mesaj çok kısa.';
  if (t.length > max) return `En fazla ${max} karakter yazabilirsin.`;
  const links = (t.match(/https?:\/\/|www\./gi) || []).length;
  if (links > maxLinks) return 'Gönderide en fazla bir bağlantı olabilir.';
  if (/(.)\1{9,}/.test(t)) return 'Aynı karakteri art arda çok fazla tekrarlama.';
  return null;
}

// Doğrulayıcılar
export const validators = {
  name: (v) => {
    const t = (v || '').trim();
    if (t.length < 3) return 'Adını ve soyadını yaz.';
    if (t.length > 60) return 'Ad soyad en fazla 60 karakter olabilir.';
    if (!/^[\p{L}][\p{L}' .-]+$/u.test(t)) return 'Ad soyad sadece harf içermeli.';
    if (!/\s/.test(t)) return 'Soyadını da yaz.';
    return null;
  },
  email: (v) => {
    const t = (v || '').trim();
    if (!t) return 'E-posta adresini yaz.';
    if (t.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) return 'Geçerli bir e-posta adresi yaz (örn: ad@ornek.com).';
    return null;
  },
  password: (v) => {
    if (!v) return 'Şifre belirle.';
    if (v.length < 8) return 'Şifre en az 8 karakter olmalı.';
    if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(v) || !/\d/.test(v)) return 'Şifrede en az bir harf ve bir rakam olmalı.';
    return null;
  },
  code: (v) => (!v || /^[A-Za-z0-9ÇĞİÖŞÜçğıöşü]{3,20}$/.test(v.trim()) ? null : 'Kod 3-20 harf veya rakamdan oluşmalı.'),
};

export function passwordStrength(v) {
  let s = 0;
  if (!v) return { score: 0, label: '' };
  if (v.length >= 8) s++;
  if (v.length >= 12) s++;
  if (/[a-zçğıöşü]/.test(v) && /[A-ZÇĞİÖŞÜ]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^\w\sçğıöşüÇĞİÖŞÜ]/.test(v)) s++;
  const score = Math.min(4, Math.max(1, s - 1));
  return { score, label: ['', 'Zayıf', 'Orta', 'İyi', 'Güçlü'][score] };
}
