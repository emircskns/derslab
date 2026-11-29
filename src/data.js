// Site içeriği ve ayarları: Supabase'teki site_config tablosundan gelir.
// Hızlı açılış için son bilinen hali tarayıcıda önbelleğe alınır, sonra sunucudan tazelenir.
import { store } from './store.js';
import { COURSES, DEPARTMENTS } from './content/catalog.js';
import { fetchSiteConfig, saveSiteConfig } from './api.js';

const DEFAULT_SETTINGS = { announcement: '', announcementOn: false, socials: {} };
const cache = () => store.get('site_cache', { settings: DEFAULT_SETTINGS, content: { depts: {}, courses: {} } });

// ---------- içerik (bölüm/ders/konu düzenlemeleri) ----------
const ORIGINAL = {
  depts: JSON.parse(JSON.stringify(DEPARTMENTS.map(({ id, title, short, status, color, lab }) => ({ id, title, short, status, color, lab })))),
  lessons: Object.fromEntries(Object.values(COURSES).map((c) => [c.id, { title: c.title, desc: c.desc, lessons: c.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, body: l.body, tasks: l.tasks.map((t) => ({ id: t.id, title: t.title, hint: t.hint })) })) }])),
};
export const originalContent = () => ORIGINAL;

export const getOverrides = () => {
  const c = cache().content || {};
  return { depts: c.depts || {}, courses: c.courses || {} };
};

export async function saveOverrides(o) {
  await saveSiteConfig('content', o);
  store.set('site_cache', { ...cache(), content: o });
  applyOverrides();
  window.dispatchEvent(new Event('contentchange'));
}

// Kayıtlı düzenlemeleri katalog nesnelerine uygula (başlangıçta ve her güncellemede)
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

// ---------- site ayarları ----------
export const getSettings = () => ({ ...DEFAULT_SETTINGS, ...(cache().settings || {}) });
export async function saveSettings(s) {
  await saveSiteConfig('settings', s);
  store.set('site_cache', { ...cache(), settings: s });
  window.dispatchEvent(new Event('settingschange'));
}

// Sunucudan en güncel ayar ve içeriği çek
export async function refreshSiteConfig() {
  try {
    const cfg = await fetchSiteConfig();
    if (!cfg) return;
    const next = { settings: { ...DEFAULT_SETTINGS, ...(cfg.settings || {}) }, content: cfg.content || { depts: {}, courses: {} } };
    const before = JSON.stringify(cache());
    store.set('site_cache', next);
    if (JSON.stringify(next) !== before) {
      applyOverrides();
      window.dispatchEvent(new Event('settingschange'));
      window.dispatchEvent(new Event('contentchange'));
    }
  } catch { /* sunucuya ulaşılamazsa önbellekteki hal kullanılır */ }
}

// ---------- yedek (admin) ----------
export function exportContent() {
  return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), ...cache() }, null, 2);
}
export async function importContent(json) {
  const data = JSON.parse(json);
  if (data.content) await saveOverrides(data.content);
  if (data.settings) await saveSettings(data.settings);
}
