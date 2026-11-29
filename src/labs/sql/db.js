import initSqlJs from 'sql.js/dist/sql-wasm.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

export const SEED = `
CREATE TABLE ogrenciler (id INTEGER PRIMARY KEY, ad TEXT, soyad TEXT, bolum TEXT, sinif INTEGER, sehir TEXT);
INSERT INTO ogrenciler VALUES
(1,'Ayşe','Yılmaz','Bilgisayar Programcılığı',1,'İstanbul'),
(2,'Mehmet','Kaya','Bilgisayar Programcılığı',2,'İstanbul'),
(3,'Zeynep','Demir','Elektrik',1,'Ankara'),
(4,'Ali','Çelik','Bilgisayar Programcılığı',1,'Bursa'),
(5,'Elif','Şahin','Elektrik',2,'İstanbul'),
(6,'Can','Aydın','Bilgisayar Programcılığı',2,'İzmir'),
(7,'Selin','Arslan','Bilgisayar Programcılığı',1,'İstanbul'),
(8,'Burak','Koç','Elektrik',1,'Kocaeli'),
(9,'Deniz','Öztürk','Bilgisayar Programcılığı',2,'Ankara'),
(10,'Ahmet','Yıldız','Elektrik',2,'İstanbul');
CREATE TABLE dersler (id INTEGER PRIMARY KEY, ad TEXT, kredi INTEGER, bolum TEXT);
INSERT INTO dersler VALUES
(1,'Programlama Temelleri',4,'Bilgisayar Programcılığı'),
(2,'Veritabanı',3,'Bilgisayar Programcılığı'),
(3,'İşletim Sistemleri',3,'Bilgisayar Programcılığı'),
(4,'Devre Analizi',4,'Elektrik'),
(5,'Matematik',3,'Ortak');
CREATE TABLE notlar (ogrenci_id INTEGER, ders_id INTEGER, vize INTEGER, final INTEGER);
INSERT INTO notlar VALUES
(1,1,70,85),(1,2,60,75),(1,3,80,90),(1,5,55,60),
(2,1,45,40),(2,2,90,95),(2,3,65,70),(2,5,30,45),
(4,1,85,80),(4,2,40,35),(4,3,50,65),(4,5,70,75),
(6,1,60,55),(6,2,75,80),(6,3,35,30),(6,5,90,85),
(7,1,95,100),(7,2,85,90),(7,3,75,80),(7,5,65,70),
(9,1,50,45),(9,2,55,60),(9,3,60,50),(9,5,40,55),
(3,4,75,80),(3,5,60,65),(5,4,40,30),(5,5,85,90),
(8,4,65,70),(8,5,50,40),(10,4,90,85),(10,5,70,60);
`;

let SQLp = null;
export function loadSql() {
  if (!SQLp) SQLp = initSqlJs({ locateFile: () => wasmUrl });
  return SQLp;
}

export async function createDb() {
  const SQL = await loadSql();
  const db = new SQL.Database();
  db.run(SEED);
  return db;
}

export function schema(db) {
  const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY rowid")[0]?.values.map((v) => v[0]) || [];
  return tables.map((t) => ({
    name: t,
    cols: db.exec(`PRAGMA table_info(${t})`)[0]?.values.map((v) => ({ name: v[1], type: v[2] })) || [],
    count: db.exec(`SELECT COUNT(*) FROM ${t}`)[0]?.values[0][0] ?? 0,
  }));
}

export function runSql(db, sql) {
  try {
    const res = db.exec(sql);
    const last = res[res.length - 1] || null;
    return { ok: true, result: last ? { columns: last.columns, rows: last.values } : null, changed: db.getRowsModified() };
  } catch (e) {
    return { ok: false, error: translate(e.message), raw: e.message };
  }
}

export function translate(msg) {
  let m;
  if ((m = msg.match(/no such table: (\S+)/))) return `"${m[1]}" diye bir tablo yok. Tablo adlarını soldaki şemadan kontrol et.`;
  if ((m = msg.match(/no such column: (\S+)/))) return `"${m[1]}" diye bir sütun yok. Yazımı kontrol et; metin değerleri tek tırnak içinde yazılır: 'İstanbul'.`;
  if ((m = msg.match(/near "(.+?)": syntax error/))) return `"${m[1]}" yakınında sözdizimi hatası. Virgülleri, tırnakları ve anahtar kelimelerin yazımını kontrol et.`;
  if (/incomplete input/.test(msg)) return 'Sorgu yarım kalmış. Kapanmamış bir tırnak ya da parantez olabilir.';
  if ((m = msg.match(/ambiguous column name: (\S+)/))) return `"${m[1]}" sütunu birden fazla tabloda var. Hangi tablodan olduğunu belirt: örn. o.${m[1].split('.').pop()}`;
  if (/UNIQUE constraint failed|PRIMARY KEY/.test(msg)) return 'Bu id zaten kullanılıyor. Birincil anahtar (PRIMARY KEY) benzersiz olmalı.';
  if (/misuse of aggregate/.test(msg)) return 'Toplama fonksiyonu (COUNT, AVG...) WHERE içinde kullanılamaz. Gruplardan sonra filtrelemek için HAVING kullan.';
  if (/table \S+ has \d+ columns but \d+ values were supplied/.test(msg)) return 'Verdiğin değer sayısı tablonun sütun sayısıyla uyuşmuyor. Ya tüm sütunlara değer ver ya da sütun adlarını belirt.';
  return msg;
}

const normVal = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v == null ? null : String(v).trim());

export function sameResult(a, b, ordered = false) {
  if (!a || !b) return false;
  if (a.columns.length !== b.columns.length || a.rows.length !== b.rows.length) return false;
  const ser = (r) => r.map((row) => JSON.stringify(row.map(normVal)));
  const x = ser(a.rows), y = ser(b.rows);
  if (!ordered) { x.sort(); y.sort(); }
  return x.every((v, i) => v === y[i]);
}

export function scalar(db, sql) {
  try { return db.exec(sql)[0]?.values[0]?.[0]; } catch { return undefined; }
}
