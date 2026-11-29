# DersLab

Üniversite dersleri için uygulamalı çalışma platformu · https://derslab.tech

## Geliştirme

```bash
npm install          # JSCPP yaması postinstall ile otomatik uygulanır
npm run dev          # http://localhost:5173
npm run build        # dist/ + sayfa başına HTML, 404.html, sitemap.xml
```

`main` dalına her gönderimde GitHub Actions siteyi derleyip derslab.tech'e yayınlar.

## Ortam değişkenleri

Ön yüzde sadece **paylaşılması güvenli** değerler kullanılır (`.env.example`):

| Değişken | Açıklama |
|---|---|
| `VITE_GA4_ID` | Google Analytics 4 ölçüm kimliği (G-XXXX). Sadece kullanıcı çerez izni verirse yüklenir. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Supabase proje adresi ve anon public anahtar. |

Yayında bu değerler GitHub → Settings → Secrets and variables → Actions → **Variables** sekmesinden verilir.
**service_role anahtarı, veritabanı şifresi ve admin şifresi asla repoya veya ön yüze konmaz.**

## Yönetim paneli

`/admin` adresinde. Şifre kodda düz metin olarak değil, PBKDF2 özeti olarak durur (`src/admin/credentials.js`).
Şifreyi değiştirmek için:

```bash
node scripts/admin-hash.mjs YENI_SIFRE
```

Önizleme sürümünde veriler tarayıcıda tutulduğu için panel sadece kendi tarayıcındaki verileri gösterir.
Supabase bağlanınca yetki sunucuda (rol + RLS) kontrol edilecek.

## Klasörler

```
src/
  config.js        marka, paketler, varsayılan kuponlar, analitik/Supabase ayarları
  routes.js        sayfa adresleri ve sayfa başlıkları (SEO)
  data.js          veri erişim katmanı (Supabase'e geçişte sadece burası değişecek)
  security.js      form doğrulama, spam koruması, hız sınırı, giriş kilidi
  analytics.js     çerez iznine bağlı analitik
  content/         ders içerikleri (konu anlatımı + görevler)
  labs/            uygulama ortamları (terminal, C, SQL, devre)
  components/      sayfalar
  admin/           yönetim paneli
scripts/
  prerender.mjs    sayfa başına HTML, 404 ve sitemap üretimi
  admin-hash.mjs   admin şifresi özeti
  patch-jscpp.cjs  C yorumlayıcısı güvenlik yaması
public/            favicon seti, manifest, robots.txt, sosyal önizleme görseli
```
