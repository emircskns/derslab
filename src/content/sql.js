// expect: referans sorgu (sonucu karşılaştırılır) · verify: (q) => boolean, q(sql) ilk değeri döndürür
export const sqlLessons = [
  {
    id: 'select',
    title: 'SELECT ile veri çekmek',
    minutes: 10,
    body: `
## Veritabanı ve tablo
Veritabanı, verileri **tablolar** halinde saklar. Tablo = satırlar (kayıtlar) + sütunlar (alanlar).
Soldaki şemada 3 tablo var: \`ogrenciler\`, \`dersler\`, \`notlar\`.

## SELECT
\`\`\`sql
SELECT * FROM ogrenciler;            -- tüm sütunlar
SELECT ad, soyad FROM ogrenciler;    -- sadece istediğin sütunlar
SELECT DISTINCT sehir FROM ogrenciler; -- tekrarsız değerler
\`\`\`
- \`*\` = tüm sütunlar
- SQL anahtar kelimelerinde büyük/küçük harf fark etmez (\`select\` = \`SELECT\`), ama büyük yazmak okumayı kolaylaştırır.
- Sorgu sonunda \`;\` kullanmak iyi alışkanlıktır.

## Takma ad (AS)
\`\`\`sql
SELECT ad AS isim FROM ogrenciler;
\`\`\`
> Sorguyu yaz, **Çalıştır** (Ctrl+Enter). Sonuç doğruysa görev kendiliğinden tamamlanır.
`,
    starter: 'SELECT * FROM ogrenciler;',
    tasks: [
      { id: 't1', title: 'Tüm öğrencileri bütün sütunlarıyla listele', hint: 'SELECT * FROM ogrenciler;', expect: 'SELECT * FROM ogrenciler' },
      { id: 't2', title: 'Sadece öğrencilerin ad ve soyadını listele', hint: 'SELECT ad, soyad FROM ogrenciler;', expect: 'SELECT ad, soyad FROM ogrenciler' },
      { id: 't3', title: 'Öğrencilerin geldiği şehirleri tekrarsız listele', hint: 'SELECT DISTINCT sehir FROM ogrenciler;', expect: 'SELECT DISTINCT sehir FROM ogrenciler' },
    ],
  },
  {
    id: 'where',
    title: 'WHERE, ORDER BY ve LIKE ile filtreleme',
    minutes: 15,
    body: `
## WHERE: koşula uyan satırlar
\`\`\`sql
SELECT * FROM ogrenciler WHERE sehir = 'İstanbul';
SELECT * FROM notlar WHERE final >= 50;
SELECT * FROM ogrenciler WHERE sinif = 2 AND sehir = 'Ankara';
\`\`\`
- Metinler **tek tırnak** içinde: \`'İstanbul'\`
- Operatörler: \`= <> < > <= >=\`, \`AND\`, \`OR\`, \`NOT\`, \`BETWEEN 50 AND 70\`, \`IN ('Ankara','İzmir')\`

## ORDER BY: sıralama
\`\`\`sql
SELECT ad, soyad FROM ogrenciler ORDER BY ad;        -- A→Z
SELECT * FROM notlar ORDER BY final DESC;            -- büyükten küçüğe
\`\`\`

## LIKE: kalıp arama
- \`%\` = herhangi sayıda karakter, \`_\` = tek karakter
\`\`\`sql
SELECT * FROM ogrenciler WHERE ad LIKE 'A%';   -- A ile başlayan
SELECT * FROM ogrenciler WHERE soyad LIKE '%r'; -- r ile biten
\`\`\`
`,
    starter: "SELECT * FROM ogrenciler WHERE sehir = 'İstanbul';",
    tasks: [
      { id: 't1', title: "İstanbul'da yaşayan öğrencileri tüm sütunlarıyla listele", hint: "WHERE sehir = 'İstanbul'", expect: "SELECT * FROM ogrenciler WHERE sehir = 'İstanbul'" },
      { id: 't2', title: 'Bilgisayar Programcılığı 2. sınıf öğrencilerinin ad ve soyadını listele', hint: "WHERE bolum = 'Bilgisayar Programcılığı' AND sinif = 2", expect: "SELECT ad, soyad FROM ogrenciler WHERE bolum = 'Bilgisayar Programcılığı' AND sinif = 2" },
      { id: 't3', title: 'Tüm öğrencilerin ad ve soyadını ada göre A→Z sırala', hint: 'ORDER BY ad', expect: 'SELECT ad, soyad FROM ogrenciler ORDER BY ad', ordered: true },
      { id: 't4', title: "Adı 'A' ile başlayan öğrencilerin ad ve soyadını listele", hint: "WHERE ad LIKE 'A%'", expect: "SELECT ad, soyad FROM ogrenciler WHERE ad LIKE 'A%'" },
    ],
  },
  {
    id: 'gruplama',
    title: 'COUNT, AVG, GROUP BY ve HAVING',
    minutes: 15,
    body: `
## Toplama (aggregate) fonksiyonları
| Fonksiyon | Ne yapar |
|---|---|
| \`COUNT(*)\` | satır sayısı |
| \`SUM(x)\` | toplam |
| \`AVG(x)\` | ortalama |
| \`MIN(x)\` / \`MAX(x)\` | en küçük / en büyük |

## GROUP BY: gruplara ayır, her gruba fonksiyon uygula
\`\`\`sql
SELECT sehir, COUNT(*) FROM ogrenciler GROUP BY sehir;
SELECT ders_id, AVG(final) FROM notlar GROUP BY ders_id;
\`\`\`
SELECT'te gruplanan sütun + toplama fonksiyonları olur.

## HAVING: gruplardan sonra filtre
\`\`\`sql
SELECT ders_id, AVG(final) FROM notlar
GROUP BY ders_id
HAVING AVG(final) > 65;
\`\`\`
> Sınav notu: **WHERE satırları**, **HAVING grupları** filtreler. WHERE içinde AVG kullanılamaz.

Yazım sırası: \`SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY\`
`,
    starter: 'SELECT COUNT(*) FROM ogrenciler;',
    tasks: [
      { id: 't1', title: 'Toplam öğrenci sayısını bul', hint: 'SELECT COUNT(*) FROM ogrenciler;', expect: 'SELECT COUNT(*) FROM ogrenciler' },
      { id: 't2', title: 'Her bölümdeki öğrenci sayısını listele (bolum, sayı)', hint: 'SELECT bolum, COUNT(*) FROM ogrenciler GROUP BY bolum;', expect: 'SELECT bolum, COUNT(*) FROM ogrenciler GROUP BY bolum' },
      { id: 't3', title: 'Her dersin final ortalamasını listele (ders_id, ortalama)', hint: 'SELECT ders_id, AVG(final) FROM notlar GROUP BY ders_id;', expect: 'SELECT ders_id, AVG(final) FROM notlar GROUP BY ders_id' },
      { id: 't4', title: "Final ortalaması 70'ten büyük olan derslerin sadece ders_id'sini listele", hint: 'GROUP BY ders_id HAVING AVG(final) > 70', expect: 'SELECT ders_id FROM notlar GROUP BY ders_id HAVING AVG(final) > 70' },
    ],
  },
  {
    id: 'join',
    title: 'JOIN ile tabloları birleştirmek',
    minutes: 20,
    body: `
## Neden JOIN?
\`notlar\` tablosunda öğrencinin adı yok, sadece \`ogrenci_id\` var. Adı görmek için \`ogrenciler\` tablosuyla **birleştirmemiz** gerekir.
- \`ogrenciler.id\` → **birincil anahtar** (primary key)
- \`notlar.ogrenci_id\` → **yabancı anahtar** (foreign key)

## INNER JOIN
\`\`\`sql
SELECT o.ad, n.final
FROM notlar n
JOIN ogrenciler o ON o.id = n.ogrenci_id;
\`\`\`
\`n\` ve \`o\` takma adlardır, uzun tablo adını tekrar yazmamak için kullanılır.

## Üç tabloyu birleştirme
\`\`\`sql
SELECT o.ad, d.ad, n.final
FROM notlar n
JOIN ogrenciler o ON o.id = n.ogrenci_id
JOIN dersler d    ON d.id = n.ders_id;
\`\`\`

## JOIN türleri (sınavda çıkar)
- **INNER JOIN** → iki tabloda da eşleşen satırlar
- **LEFT JOIN** → soldaki tablonun tümü + eşleşenler (eşleşmeyen yerde NULL)
- **RIGHT / FULL JOIN** → sağdaki tüm / her iki tablonun tümü
`,
    starter: 'SELECT o.ad, n.final\nFROM notlar n\nJOIN ogrenciler o ON o.id = n.ogrenci_id;',
    tasks: [
      { id: 't1', title: 'Her not kaydı için öğrenci adı, ders adı ve finali listele', hint: 'notlar + ogrenciler + dersler: iki JOIN', expect: 'SELECT o.ad, d.ad, n.final FROM notlar n JOIN ogrenciler o ON o.id = n.ogrenci_id JOIN dersler d ON d.id = n.ders_id' },
      { id: 't2', title: "Veritabanı dersinden finali 70 ve üstü olan öğrencilerin adı ve finali", hint: "... WHERE d.ad = 'Veritabanı' AND n.final >= 70", expect: "SELECT o.ad, n.final FROM notlar n JOIN ogrenciler o ON o.id = n.ogrenci_id JOIN dersler d ON d.id = n.ders_id WHERE d.ad = 'Veritabanı' AND n.final >= 70" },
      { id: 't3', title: 'Her öğrencinin adı ve tüm derslerdeki final ortalaması', hint: 'JOIN + GROUP BY o.id', expect: 'SELECT o.ad, AVG(n.final) FROM notlar n JOIN ogrenciler o ON o.id = n.ogrenci_id GROUP BY o.id' },
    ],
  },
  {
    id: 'dml',
    title: 'INSERT, UPDATE, DELETE ile veri değiştirmek',
    minutes: 15,
    body: `
## INSERT: kayıt ekle
\`\`\`sql
INSERT INTO ogrenciler (id, ad, soyad, bolum, sinif, sehir)
VALUES (11, 'Adın', 'Soyadın', 'Bilgisayar Programcılığı', 1, 'İstanbul');
\`\`\`

## UPDATE: kayıt güncelle
\`\`\`sql
UPDATE ogrenciler SET sinif = 2 WHERE id = 4;
\`\`\`
**WHERE'i unutursan TÜM satırlar güncellenir!** Gerçek hayatta bunun geri dönüşü yok.

## DELETE: kayıt sil
\`\`\`sql
DELETE FROM notlar WHERE final < 40;
\`\`\`
WHERE olmadan \`DELETE FROM notlar;\` tablodaki her şeyi siler.

## DDL ve DML farkı (sınav)
- **DDL** (yapıyı değiştirir): \`CREATE, ALTER, DROP\`
- **DML** (veriyi değiştirir): \`INSERT, UPDATE, DELETE\`
- **DQL**: \`SELECT\`

> Bir şey bozarsan **Veritabanını sıfırla** butonu her şeyi ilk haline getirir.
`,
    starter: "INSERT INTO ogrenciler (id, ad, soyad, bolum, sinif, sehir)\nVALUES (11, 'Adın', 'Soyadın', 'Bilgisayar Programcılığı', 1, 'İstanbul');",
    tasks: [
      { id: 't1', title: "Kendini id = 11 ile ekle (bölüm: Bilgisayar Programcılığı)", hint: 'INSERT INTO ogrenciler (...) VALUES (11, ...);', verify: (q) => q("SELECT COUNT(*) FROM ogrenciler WHERE id = 11 AND bolum = 'Bilgisayar Programcılığı'") === 1 },
      { id: 't2', title: "Mehmet Kaya'nın (id 2) şehrini 'Kocaeli' olarak güncelle", hint: "UPDATE ogrenciler SET sehir = 'Kocaeli' WHERE id = 2;", verify: (q) => q('SELECT sehir FROM ogrenciler WHERE id = 2') === 'Kocaeli' && q("SELECT COUNT(*) FROM ogrenciler WHERE sehir = 'Kocaeli' AND id <= 10") === 2 },
      { id: 't3', title: "Finali 40'ın altında olan not kayıtlarını sil", hint: 'DELETE FROM notlar WHERE final < 40;', verify: (q) => q('SELECT COUNT(*) FROM notlar WHERE final < 40') === 0 && q('SELECT COUNT(*) FROM notlar') === 29 },
    ],
  },
];
