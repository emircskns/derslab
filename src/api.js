// Sunucu katmanı: tüm kalıcı veriler Supabase'te (PostgreSQL + Auth) tutulur.
// Güvenlik veritabanındaki RLS kurallarıyla sağlanır; buradaki kontroller sadece kullanıcı deneyimi içindir.
// Ön yüzde sadece URL ve "publishable" anahtar bulunur. Gizli anahtarlar asla buraya konmaz.
import { SUPABASE } from './config.js';
import { DEPARTMENTS } from './content/catalog.js';

export const configured = !!(SUPABASE.url && SUPABASE.anonKey);
const REF = configured ? new URL(SUPABASE.url).hostname.split('.')[0] : 'x';
const STORAGE_KEY = `sb-${REF}-auth-token`;

let clientP = null;
// supabase-js'i sadece gerektiğinde yükle (ana sayfa hızlı açılsın)
export function client() {
  if (!configured) return Promise.reject(new Error('Sunucu bağlantısı yapılandırılmamış.'));
  if (!clientP) {
    clientP = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(SUPABASE.url, SUPABASE.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: STORAGE_KEY },
      }));
  }
  return clientP;
}

// Tarayıcıda kayıtlı oturum var mı? (kütüphaneyi yüklemeden hızlı kontrol)
export function hasStoredSession() {
  try { return !!localStorage.getItem(STORAGE_KEY) || /[?&#](code|access_token|error_description)=/.test(location.href); } catch { return false; }
}

// Sunucu hatalarını Türkçe ve anlaşılır hale getir
export function niceError(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e || '');
  if (/Invalid login credentials/i.test(m)) return 'E-posta veya şifre hatalı.';
  if (/Email not confirmed/i.test(m)) return 'E-posta adresini henüz doğrulamadın. Gelen kutundaki bağlantıya tıkla.';
  if (/already registered|already been registered|User already exists/i.test(m)) return 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.';
  if (/rate limit|too many|security purposes/i.test(m)) return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.';
  if (/Password should be|weak password/i.test(m)) return 'Şifre çok zayıf. En az 8 karakter, harf ve rakam kullan.';
  if (/same.*password|different from the old/i.test(m)) return 'Yeni şifre eskisinden farklı olmalı.';
  if (/Failed to fetch|NetworkError|Load failed|fetch failed/i.test(m)) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.';
  if (/JWT|not authenticated|Auth session missing/i.test(m)) return 'Oturumun sona erdi. Lütfen tekrar giriş yap.';
  if (/row-level security|permission denied|Yetkisiz/i.test(m)) return 'Bu işlem için yetkin yok.';
  if (/relation .* does not exist|Could not find the (function|table)/i.test(m)) return 'Sunucu kurulumu tamamlanmamış. Lütfen biraz sonra tekrar dene.';
  return m || 'Beklenmeyen bir hata oluştu.';
}

const fail = (error) => { throw new Error(niceError(error)); };
const run = async (fn) => { const sb = await client(); const { data, error } = await fn(sb); if (error) fail(error); return data; };

// ---------- profil → uygulama kullanıcısı ----------
export function toUser(p, email) {
  if (!p) return null;
  const dept = DEPARTMENTS.find((d) => d.id === p.dept_id);
  return {
    id: p.id,
    email: email || p.email || '',
    name: p.name,
    handle: p.handle,
    deptId: p.dept_id || null,
    bolum: dept ? dept.title : '',
    sinif: p.sinif || '',
    color: p.color,
    code: p.invite_code,
    ref: p.ref_code,
    plan: p.plan_until ? { id: p.plan_id, name: p.plan_name || 'Premium', until: new Date(p.plan_until).getTime() } : null,
    banned: !!p.banned,
    isAdmin: !!p.is_admin,
    createdAt: new Date(p.created_at).getTime(),
  };
}

// ---------- hesap ----------
export async function currentUser() {
  const sb = await client();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
  if (error) fail(error);
  if (!data) return null;
  if (data.banned) { await sb.auth.signOut(); throw new Error('Bu hesap askıya alınmış. Destek için bize yaz.'); }
  return toUser(data, session.user.email);
}

export async function onAuthChange(cb) {
  const sb = await client();
  const { data } = sb.auth.onAuthStateChange((event, session) => cb(event, session));
  return () => data.subscription.unsubscribe();
}

const siteUrl = (path) => location.origin + path;

export async function signUp({ name, email, password, deptId, sinif, ref }) {
  const sb = await client();
  const { data, error } = await sb.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { name, dept_id: deptId, sinif, ref: ref ? ref.trim().toUpperCase() : null }, emailRedirectTo: siteUrl('/derslerim') },
  });
  if (error) fail(error);
  // E-posta doğrulaması açıksa oturum gelmez; mevcut e-postada Supabase boş kimlik listesi döndürür
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error(niceError('already registered'));
  if (!data.session) return { needsConfirm: true };
  return { user: await currentUser() };
}

export async function signIn(email, password) {
  const sb = await client();
  const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) fail(error);
  return currentUser();
}

export async function signOut() {
  try { const sb = await client(); await sb.auth.signOut(); } catch { /* oturum zaten yok */ }
}

export async function sendReset(email) {
  const sb = await client();
  const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: siteUrl('/sifre-yenile') });
  if (error) fail(error);
}

export async function resendConfirm(email) {
  const sb = await client();
  const { error } = await sb.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: siteUrl('/derslerim') } });
  if (error) fail(error);
}

export async function updatePassword(password) {
  const sb = await client();
  const { error } = await sb.auth.updateUser({ password });
  if (error) fail(error);
}

export async function updateProfile(id, patch) {
  const row = {};
  if ('name' in patch) row.name = patch.name;
  if ('deptId' in patch) row.dept_id = patch.deptId;
  if ('sinif' in patch) row.sinif = patch.sinif;
  await run((sb) => sb.from('profiles').update(row).eq('id', id));
}

export const deleteMyAccount = async () => { await run((sb) => sb.rpc('delete_my_account')); await signOut(); };

// ---------- ilerleme ve seri ----------
export async function loadProgress() {
  const rows = await run((sb) => sb.from('progress').select('course_id,lesson_id,task_id'));
  const map = {};
  for (const r of rows) (map[`${r.course_id}/${r.lesson_id}`] ||= []).push(r.task_id);
  return map;
}

export async function saveTasks(courseId, lessonId, taskIds) {
  if (!taskIds.length) return;
  await run((sb) => sb.from('progress').upsert(taskIds.map((t) => ({ course_id: courseId, lesson_id: lessonId, task_id: t })), { onConflict: 'user_id,course_id,lesson_id,task_id', ignoreDuplicates: true }));
}

export async function loadDays() {
  const rows = await run((sb) => sb.from('activity_days').select('day').order('day', { ascending: false }).limit(400));
  return rows.map((r) => r.day);
}

export async function saveDay(day) {
  await run((sb) => sb.from('activity_days').upsert({ day }, { onConflict: 'user_id,day', ignoreDuplicates: true }));
}

// ---------- topluluk ----------
export const getFeed = () => run((sb) => sb.rpc('get_feed', { p_limit: 80 }));
export const createPost = (text, kind, pinned = false) => run((sb) => sb.from('posts').insert({ text, kind, pinned }));
export const deletePost = (id) => run((sb) => sb.from('posts').delete().eq('id', id));
export const setPinned = (id, pinned) => run((sb) => sb.from('posts').update({ pinned }).eq('id', id));
export const createReply = (postId, text) => run((sb) => sb.from('replies').insert({ post_id: postId, text }));
export const like = (postId, on, userId) => run((sb) => (on ? sb.from('likes').insert({ post_id: postId }) : sb.from('likes').delete().eq('post_id', postId).eq('user_id', userId)));

// ---------- paket, kupon, sipariş ----------
export async function checkCoupon(code) {
  const r = await run((sb) => sb.rpc('check_coupon', { p_code: code }));
  if (r.error) return { error: r.error };
  return { coupon: { code: r.code, type: r.type, value: r.value, plan: r.plan, label: r.label } };
}
export const createOrder = (plan, coupon) => run((sb) => sb.rpc('create_order', { p_plan: plan, p_coupon: coupon || null }));
export const myOrders = () => run((sb) => sb.from('orders').select('*').order('created_at', { ascending: false }).limit(10));
export const cancelOrder = (id) => run((sb) => sb.rpc('cancel_my_order', { p_id: id }));

// ---------- site ayarları (herkese açık okuma, kütüphanesiz hızlı istek) ----------
export async function fetchSiteConfig() {
  if (!configured) return null;
  const res = await fetch(`${SUPABASE.url}/rest/v1/site_config?select=key,value`, { headers: { apikey: SUPABASE.anonKey, Authorization: `Bearer ${SUPABASE.anonKey}` } });
  if (!res.ok) throw new Error('site_config ' + res.status);
  const rows = await res.json();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
export const saveSiteConfig = (key, value) => run((sb) => sb.from('site_config').upsert({ key, value, updated_at: new Date().toISOString() }));

// ---------- admin (yetki veritabanında kontrol edilir) ----------
export const admin = {
  stats: () => run((sb) => sb.rpc('admin_stats')),
  users: () => run((sb) => sb.rpc('admin_list_users')),
  orders: () => run((sb) => sb.rpc('admin_list_orders')),
  decide: (id, approve) => run((sb) => sb.rpc('admin_decide_order', { p_id: id, p_approve: approve })),
  grant: (userId, plan, days) => run((sb) => sb.rpc('admin_grant_plan', { p_user: userId, p_plan: plan, p_days: days })),
  revoke: (userId) => run((sb) => sb.rpc('admin_revoke_plan', { p_user: userId })),
  setBanned: (userId, banned) => run((sb) => sb.from('profiles').update({ banned }).eq('id', userId)),
  setProfile: (userId, patch) => run((sb) => sb.from('profiles').update(patch).eq('id', userId)),
  deleteUser: (userId) => run((sb) => sb.rpc('admin_delete_user', { p_user: userId })),
  userProgress: (userId) => run((sb) => sb.from('progress').select('course_id,lesson_id,task_id').eq('user_id', userId)),
  userDays: (userId) => run((sb) => sb.from('activity_days').select('day').eq('user_id', userId)),
  coupons: () => run((sb) => sb.from('coupons').select('*').order('code')),
  saveCoupon: (c) => run((sb) => sb.from('coupons').upsert(c)),
  deleteCoupon: (code) => run((sb) => sb.from('coupons').delete().eq('code', code)),
  posts: () => run((sb) => sb.rpc('get_feed', { p_limit: 200 })),
};
