// Marka ve iş kuralları
export const BRAND = {
  name: 'DersLab',
  slogan: 'Dersi ezberleme, çalıştır.',
  school: 'Beykent Üniversitesi',
  domain: 'derslab.tech',
  email: 'merhaba@derslab.tech',
};

// Sosyal medya: hesap adları gelince url'leri güncelle
export const SOCIAL = [
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/' },
  { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/' },
  { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/' },
  { id: 'x', label: 'X', url: 'https://x.com/' },
  { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/' },
];

// Paketler (TL)
export const PLANS = [
  { id: 'monthly', name: 'Aylık', price: 299, months: 1, per: '/ ay', note: 'Vize ya da final haftası için. İstediğin zaman iptal.' },
  { id: 'semester', name: 'Dönemlik', price: 999, months: 4, per: '/ 4 ay', note: 'Vizeden finale tüm dönem. Aylığa göre %16 avantajlı.', best: true },
  { id: 'yearly', name: 'Yıllık', price: 1799, months: 12, per: '/ 12 ay', note: 'Güz + bahar + yaz okulu. Ayda yaklaşık 150 TL.' },
];

// Kupon kodları veritabanında (coupons tablosu) tutulur ve admin panelinden yönetilir.

// Erişim: her derste ilk N konu, kayıtlı kullanıcıya ücretsiz. Sonrası premium.
export const FREE_LESSONS = 1;

export function lessonAccess(index) {
  return index < FREE_LESSONS ? 'free' : 'premium';
}

export function priceFor(planId, coupon) {
  const plan = PLANS.find((p) => p.id === planId);
  if (!plan) return 0;
  if (!coupon) return plan.price;
  if (coupon.type === 'fixed') return coupon.plan === planId ? coupon.value : plan.price;
  return Math.round(plan.price * (100 - coupon.value) / 100);
}

export const tl = (n) => n.toLocaleString('tr-TR') + ' TL';

// Analitik: GA4 ölçüm kimliği (örn: G-XXXXXXX). Ortam değişkeninden okunur: VITE_GA4_ID
// Ölçüm kimliği gizli bir bilgi değildir ama yine de koda gömmek yerine ortam değişkeninde tutuyoruz.
export const ANALYTICS = {
  ga4Id: import.meta.env.VITE_GA4_ID || '',
};

// Supabase: URL ve "publishable" anahtar herkese açık bilgilerdir, ön yüzde bulunmaları normaldir
// (güvenliği veritabanındaki RLS kuralları sağlar). service_role / secret anahtar ve veritabanı şifresi
// ASLA ön yüze veya repoya konmaz. Ortam değişkeniyle değiştirilebilir; 'off' yazılırsa bağlantı kapanır.
const envUrl = import.meta.env.VITE_SUPABASE_URL;
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const SUPABASE = envUrl === 'off' ? { url: '', anonKey: '' } : {
  url: envUrl || 'https://snunskyjtlwardtxwuqh.supabase.co',
  anonKey: envKey || 'sb_publishable_n8fCUtzfSzMzFnBWAqUE0A_TZ3hjfdF',
};
