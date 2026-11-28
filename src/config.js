// Marka ve iş kuralları — isim seçilince sadece burayı değiştir.
export const BRAND = {
  name: 'DersLab',
  tagline: 'Notu okuma, dersi yap.',
  school: 'Beykent Üniversitesi',
};

// Ücretlendirme (TL)
export const PRICES = {
  monthly: 49,
  semester: 149,
};

// Kupon kodları: tip 'percent' (yüzde) veya 'fixed' (dönemlik paket için sabit fiyat)
export const COUPONS = {
  LANSMAN: { type: 'fixed', plan: 'semester', value: 99, label: 'Lansman: dönemlik 99 TL' },
  TIKTOK10: { type: 'percent', value: 10, label: 'TikTok kodu: %10 indirim' },
  FINAL20: { type: 'percent', value: 20, label: 'Final haftası: %20 indirim' },
};

// Erişim kuralı (her ders için): 0. konu herkese açık, 1. konu kayıtla açık, sonrası premium
export const FREE_LESSONS = 1;
export const SIGNUP_LESSONS = 1;

export function lessonAccess(index) {
  if (index < FREE_LESSONS) return 'free';
  if (index < FREE_LESSONS + SIGNUP_LESSONS) return 'signup';
  return 'premium';
}
