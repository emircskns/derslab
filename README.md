# DersLab

Üniversite dersleri için uygulamalı çalışma platformu · https://derslab.tech

## Geliştirme

```bash
npm install          # JSCPP yaması postinstall ile otomatik uygulanır
npm run dev          # http://localhost:5173
npm run build        # dist/ + sayfa başına HTML, 404.html, sitemap.xml
```

`main` dalına her gönderimde GitHub Actions siteyi derleyip derslab.tech'e yayınlar.

## Veritabanı (Supabase)

Tüm kalıcı veriler Supabase'te: hesaplar (Supabase Auth), profiller, ilerleme, günlük seri,
topluluk, kuponlar, siparişler ve site ayarları. Tablo, güvenlik kuralı (RLS) ve fonksiyonların
tamamı `supabase/schema.sql` dosyasında.

**Kurulum / güncelleme:** Supabase → SQL Editor → New query → `supabase/schema.sql` içeriğini yapıştır → Run.
Dosya tekrar çalıştırılabilir; mevcut veriyi silmez.

Güvenlik modeli:
- Her tabloda RLS açık. Kullanıcı sadece kendi profilini, ilerlemesini ve siparişini görür.
- Paket, Premium ve admin alanlarını kullanıcı değiştiremez (veritabanı tetikleyicisi engeller).
- Sipariş tutarı ve kupon indirimi sunucuda hesaplanır; kupon listesi dışarıya kapalıdır.
- Topluluk için uzunluk, bağlantı ve hız sınırı sunucuda da uygulanır.

## Ortam değişkenleri

Ön yüzde sadece **paylaşılması güvenli** değerler kullanılır (`.env.example`):

| Değişken | Açıklama |
|---|---|
| `VITE_GA4_ID` | Google Analytics 4 ölçüm kimliği (G-XXXX). Sadece kullanıcı çerez izni verirse yüklenir. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Supabase proje adresi ve publishable anahtar. Boşsa `src/config.js`'teki varsayılan kullanılır, `off` yazılırsa bağlantı kapanır. |

**service_role / secret anahtar ve veritabanı şifresi asla repoya veya ön yüze konmaz.**

## Yönetim paneli

`/admin` adresinde, normal DersLab hesabıyla giriş yapılır. Yetki veritabanında tutulur.
Bir hesabı yönetici yapmak için SQL Editor'da:

```sql
update public.profiles set is_admin = true
 where id = (select id from auth.users where email = 'ornek@eposta.com');
```

Panelde: genel bakış, kullanıcılar, siparişler (ödeme onayı), kuponlar, bölümler, ders içerikleri,
topluluk duyuruları, duyuru şeridi ve sosyal medya ayarları.

## Klasörler

```
src/
  config.js        marka, paketler, analitik/Supabase ayarları
  api.js           Supabase istemcisi ve tüm sunucu çağrıları
  routes.js        sayfa adresleri ve sayfa başlıkları (SEO)
  data.js          site içeriği/ayarları (site_config) önbelleği
  security.js      form doğrulama, spam koruması, hız sınırı, giriş kilidi
  analytics.js     çerez iznine bağlı analitik
  content/         ders içerikleri (konu anlatımı + görevler)
  labs/            uygulama ortamları (terminal, C, SQL, devre)
  components/      sayfalar
  admin/           yönetim paneli
scripts/
  prerender.mjs    sayfa başına HTML, 404 ve sitemap üretimi
  patch-jscpp.cjs  C yorumlayıcısı güvenlik yaması
supabase/
  schema.sql       tablolar, RLS kuralları, tetikleyiciler, fonksiyonlar
public/            favicon seti, manifest, robots.txt, sosyal önizleme görseli
```
