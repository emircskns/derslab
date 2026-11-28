# DersLab (geçici ad)

Beykent Üniversitesi öğrencileri için uygulamalı ders çalışma platformu. Her ders kendi ortamıyla gelir:

| Ders | Ortam |
|---|---|
| İşletim Sistemleri | Linux terminal simülatörü (sanal dosya sistemi, izinler, süreçler, pipe) |
| Programlama Temelleri (C) | Tarayıcıda C çalıştırma + Türkçe hata açıklamaları + test bazlı görevler |
| Veritabanı (SQL) | sql.js ile hazır okul veritabanı, sonuç karşılaştırmalı görevler |
| Doğru Akım Devreleri (Elektrik) | Devre tahtası: pil, direnç, LED, anahtar; akım/gerilim hesabı, LED yanması, kısa devre |

## Çalıştırma

```bash
npm install          # JSCPP yaması postinstall ile otomatik uygulanır
npm run dev          # http://localhost:5173
npm run build        # dist/ → Vercel/Netlify'a yüklenebilir
npm run build:single # dist/index.html → tek dosya (önizleme/paylaşım)
```

## Klasörler

```
src/
  config.js            ← marka adı, fiyatlar, kupon kodları, ücretsiz konu kuralı
  content/             ← DERS İÇERİKLERİ (konu anlatımı + görevler)
    catalog.js         ← bölümler ve dersler listesi
    os.js  c.js  sql.js  circuit.js
  labs/                ← uygulama ortamları
    terminal/  c/  sql/  circuit/
  components/          ← sayfalar (ana sayfa, ders, konu, fiyat, kayıt)
scripts/
  patch-jscpp.cjs      ← C yorumlayıcısındaki eval() kullanımını güvenli hale getirir
```

## Yeni konu eklemek

`src/content/` içindeki ilgili dosyaya bir nesne ekle:

- **Terminal:** `check: (s) => ...` (s.fs, s.cwd, s.history, s.procs)
- **C:** `starter` (başlangıç kodu) + `tests: [{ input, expected }]`
- **SQL:** `expect: 'SELECT ...'` (referans sorgu) veya `verify: (q) => ...`
- **Devre:** `initial: [...]` (hazır devre) + `check: (s) => ...`

## Sıradaki işler

- [ ] İsim + domain
- [ ] Supabase: gerçek kayıt/giriş ve ilerleme kaydı (şu an localStorage)
- [ ] Ödeme: iyzico / PayTR (şahıs şirketi gerekli)
- [ ] Davet kodu ve kuponların sunucu tarafında doğrulanması
- [ ] Ders notlarından yeni konular
