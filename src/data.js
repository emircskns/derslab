// Veri erişim katmanı. Şu an tarayıcı deposunu kullanıyor; Supabase bağlanınca bu dosyadaki
// fonksiyonların içi değişecek, arayüz bileşenleri aynı kalacak.
import { store } from './store.js';
import { COUPONS as BASE_COUPONS, PLANS } from './config.js';
import { COURSES, DEPARTMENTS } from './content/catalog.js';

// ---------- kullanıcılar ----------
export const listUsers = () => Object.values(store.get('accounts', {})).map(({ pass, ...u }) => u).sort((a, b) => b.createdAt - a.createdAt);

export function updateAccount(email, patch) {
  const all = store.get('accounts', {});
  if (!all[email]) return null;
  all[email] = { ...all[email], ...patch };
  store.set('accounts', all);
  const cur = store.get('user', null);
  if (cur && cur.email === email) { const { pass, ...u } = all[email]; store.set('user', u); }
  return all[email];
}

export function deleteAccount(email) {
  const all = store.get('accounts', {});
  delete all[email];
  store.set('accounts', all);
  store.set('progress_' + email, {});
  store.set('act_' + email, { days: [], best: 0 });
  const cur = store.get('user', null);
  if (cur && cur.email === email) store.set('user', null);
}

export function grantPlan(email, planId, days) {
  const p = PLANS.find((x) => x.id === planId) || { id: 'admin', name: 'Hediye' };
  return updateAccount(email, { plan: { id: p.id, name: p.name, until: Date.now() + days * 864e5, by: 'admin' } });
}

export const userProgress = (email) => store.get('progress_' + email, {});
export const userActivity = (email) => store.get('act_' + email, { days: [], best: 0 });

// ---------- kuponlar ----------
export function listCoupons() {
  const custom = store.get('coupons', {});
  const base = Object.fromEntries(Object.entries(BASE_COUPONS).map(([code, c]) => [code, { code, ...c, active: true, uses: 0, maxUses: 0, expires: null, builtIn: true }]));
  const usage = store.get('coupon_uses', {});
  const merged = { ...base, ...custom };
  return Object.values(merged).map((c) => ({ ...c, uses: usage[c.code] || 0 })).sort((a, b) => a.code.localeCompare(b.code));
}

export function saveCoupon(c) {
  const all = store.get('coupons', {});
  all[c.code] = { ...c, builtIn: false };
  store.set('coupons', all);
}

export function deleteCoupon(code) {
  const all = store.get('coupons', {});
  if (all[code]) { delete all[code]; store.set('coupons', all); return; }
  // yerleşik kupon: devre dışı olarak işaretle
  all[code] = { ...BASE_COUPONS[code], code, active: false, deleted: true };
  store.set('coupons', all);
}

// Sepette kullanılabilir kupon (aktif, süresi dolmamış, kullanım sınırı aşılmamış)
export function findCoupon(code) {
  const c = listCoupons().find((x) => x.code === (code || '').trim().toUpperCase());
  if (!c || !c.active || c.deleted) return { error: 'Bu kod geçerli değil.' };
  if (c.expires && c.expires < Date.now()) return { error: 'Bu kodun süresi dolmuş.' };
  if (c.maxUses && c.uses >= c.maxUses) return { error: 'Bu kodun kullanım hakkı dolmuş.' };
  return { coupon: c };
}

export function useCoupon(code) {
  const u = store.get('coupon_uses', {});
  u[code] = (u[code] || 0) + 1;
  store.set('coupon_uses', u);
}

// ---------- içerik (bölüm/ders/konu düzenlemeleri) ----------
const ORIGINAL = {
  depts: JSON.parse(JSON.stringify(DEPARTMENTS.map(({ id, title, short, status, color, lab }) => ({ id, title, short, status, color, lab })))),
  lessons: Object.fromEntries(Object.values(COURSES).map((c) => [c.id, { title: c.title, desc: c.desc, lessons: c.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, body: l.body, tasks: l.tasks.map((t) => ({ id: t.id, title: t.title, hint: t.hint })) })) }])),
};
export const originalContent = () => ORIGINAL;

export const getOverrides = () => store.get('content', { depts: {}, courses: {} });

export function saveOverrides(o) {
  store.set('content', o);
  applyOverrides();
}

// Kayıtlı düzenlemeleri katalog nesnelerine uygula (başlangıçta ve her kayıtta)
export function applyOverrides() {
  const o = getOverrides();
  for (const d of DEPARTMENTS) {
    const base = ORIGINAL.depts.find((x) => x.id === d.id);
    Object.assign(d, base, o.depts?.[d.id] || {});
  }
  for (const c of Object.values(COURSES)) {
    const base = ORIGINAL.lessons[c.id];
    const co = o.courses?.[c.id] || {};
    c.title = co.title || base.title;
    c.desc = co.desc || base.desc;
    // yeni eklenen okuma konuları
    c.lessons = c.lessons.filter((l) => !l.custom);
    for (const add of co.added || []) c.lessons.push({ ...add, custom: true, tasks: [{ id: 'oku', title: 'Konuyu okudum, anladım', hint: 'Konu anlatımını sonuna kadar oku, sonra butona bas.', manual: true }] });
    for (const l of c.lessons) {
      const bl = base.lessons.find((x) => x.id === l.id);
      const lo = co.lessons?.[l.id] || {};
      if (bl) {
        l.title = lo.title || bl.title;
        l.minutes = lo.minutes || bl.minutes;
        l.body = lo.body ?? bl.body;
        for (const t of l.tasks) {
          const bt = bl.tasks.find((x) => x.id === t.id);
          const to = lo.tasks?.[t.id] || {};
          if (bt) { t.title = to.title || bt.title; t.hint = to.hint ?? bt.hint; }
        }
      }
      l.hidden = !!lo.hidden;
    }
  }
}

// ---------- topluluk ----------
export const listPosts = () => store.get('posts', []);
export const savePosts = (p) => store.set('posts', p);

// ---------- site ayarları ----------
export const getSettings = () => store.get('settings', { announcement: '', announcementOn: false, socials: {} });
export const saveSettings = (s) => { store.set('settings', s); window.dispatchEvent(new Event('settingschange')); };

// ---------- yedek ----------
const KEYS = ['accounts', 'coupons', 'coupon_uses', 'content', 'posts', 'settings', 'events'];
export function exportAll() {
  return JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, store.get(k, null)])), null, 2);
}
export function importAll(json) {
  const data = JSON.parse(json);
  for (const k of KEYS) if (k in data && data[k] != null) store.set(k, data[k]);
  applyOverrides();
}
