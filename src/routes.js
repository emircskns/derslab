// Sayfa adları (uygulama içi) <-> gerçek URL yolları
// '' → /, 'bolum-bp' → /bolum/bp, 'ders-os' → /ders/os, 'konu-os-2' → /ders/os/2, diğerleri → /ad
export const STATIC_PAGES = ['bolumler', 'derslerim', 'paketler', 'topluluk', 'ozellikler', 'hakkinda', 'sss', 'profil', 'giris', 'kayit', 'gizlilik', 'kullanim-kosullari', 'cerez-politikasi', 'admin', 'sifre-yenile'];

export function nameToPath(name) {
  if (!name) return '/';
  let m;
  if ((m = name.match(/^bolum-(\w+)$/))) return `/bolum/${m[1]}`;
  if ((m = name.match(/^ders-(\w+)$/))) return `/ders/${m[1]}`;
  if ((m = name.match(/^konu-(\w+)-(\d+)$/))) return `/ders/${m[1]}/${m[2]}`;
  if (name === 'fiyat') return '/paketler';
  if (name === 'dersler') return '/bolumler';
  return '/' + name;
}

export function parsePath(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  let m;
  if (p === '/' || p === '/index.html') return { page: 'home' };
  if ((m = p.match(/^\/bolum\/(\w+)$/))) return { page: 'dept', id: m[1] };
  if ((m = p.match(/^\/ders\/(\w+)$/))) return { page: 'course', id: m[1] };
  if ((m = p.match(/^\/ders\/(\w+)\/(\d+)$/))) return { page: 'lesson', id: m[1], index: +m[2] - 1 };
  const name = p.slice(1);
  if (name === 'dersler') return { page: 'bolumler' };
  if (name === 'fiyat') return { page: 'paketler' };
  if (STATIC_PAGES.includes(name)) return { page: name };
  return { page: '404' };
}

// Eski #hash bağlantılarını (paylaşılmış linkler) yeni yollara çevir
export function legacyHashToPath(hash) {
  const h = (hash || '').replace(/^#/, '');
  if (!h) return null;
  if (/^(bolum|ders|konu)-/.test(h) || STATIC_PAGES.includes(h) || h === 'dersler' || h === 'fiyat') return nameToPath(h);
  return null;
}

// Sayfa başlıkları ve açıklamaları (SEO + sekme başlığı)
export const META = {
  home: ['DersLab · Derslerini uygulayarak öğren', 'Üniversite dersleri için konu anlatımı ve uygulama ortamı aynı ekranda. Terminal, kod editörü, SQL ve devre tahtasıyla çalış.'],
  bolumler: ['Bölümler · DersLab', 'Bilgisayar Programcılığı, Elektrik ve yakında açılacak bölümler. Bölümünü seç, derslerin hazır gelsin.'],
  ozellikler: ['Özellikler · DersLab', 'Uygulama ortamları, Türkçe hata açıklamaları, günlük seri ve öğrenci topluluğu.'],
  paketler: ['Paketler ve Ücretler · DersLab', 'Kayıt ücretsiz, her derste ilk konu ücretsiz. Aylık, dönemlik ve yıllık paketler.'],
  hakkinda: ['Hakkında · DersLab', 'DersLab, Beykent Üniversitesi öğrencileri tarafından kuruldu. Hikâyemiz ve yol haritamız.'],
  sss: ['Sık Sorulan Sorular · DersLab', 'Ücretler, bölümler, ödeme, iptal ve davet kodu hakkında sık sorulan sorular.'],
  topluluk: ['Topluluk · DersLab', 'Kayıtlı öğrencilere özel topluluk: soru sor, not paylaş, günün sorusunu çöz.'],
  gizlilik: ['Gizlilik Politikası ve KVKK Aydınlatma Metni · DersLab', 'DersLab kişisel verilerini nasıl işler ve korur.'],
  'kullanim-kosullari': ['Kullanım Koşulları · DersLab', 'DersLab hizmetinin kullanım şartları.'],
  'cerez-politikasi': ['Çerez Politikası · DersLab', 'DersLab hangi çerezleri ve benzeri teknolojileri kullanır.'],
  derslerim: ['Derslerim · DersLab', ''],
  profil: ['Profilim · DersLab', ''],
  admin: ['Yönetim Paneli · DersLab', ''],
  'sifre-yenile': ['Şifre yenile · DersLab', ''],
  404: ['Sayfa bulunamadı · DersLab', ''],
};
