// Build sonrası: her herkese açık sayfa için ayrı index.html (doğru başlık/açıklama + 200 durum kodu),
// özel 404.html ve sitemap.xml üretir.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { META } from '../src/routes.js';

const SITE = 'https://derslab.tech';
const dist = new URL('../dist/', import.meta.url);
const base = readFileSync(new URL('index.html', dist), 'utf8');

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function page(path, title, desc, { noindex = false } = {}) {
  const url = SITE + (path === '/' ? '/' : path + '/');
  let h = base
    .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(desc)}"`)
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(title)}"`)
    .replace(/(<meta name="twitter:title" content=")[^"]*"/, `$1${esc(title)}"`)
    .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(desc)}"`)
    .replace(/(<meta name="twitter:description" content=")[^"]*"/, `$1${esc(desc)}"`);
  if (noindex) h = h.replace('content="index, follow"', 'content="noindex, follow"');
  return h;
}

// Sayfalar (bölüm ve ders kimlikleri katalogla aynı olmalı)
const PUBLIC = ['bolumler', 'ozellikler', 'paketler', 'hakkinda', 'sss', 'topluluk', 'gizlilik', 'kullanim-kosullari', 'cerez-politikasi'];
const DEPTS = { bp: 'Bilgisayar Programcılığı', elk: 'Elektrik' };
const COURSES = { os: 'İşletim Sistemleri', c: 'Programlama Temelleri (C)', sql: 'Veritabanı Yönetimi (SQL)', devre: 'Doğru Akım Devreleri' };
const PRIVATE = ['derslerim', 'profil', 'admin', 'giris', 'kayit', 'sifre-yenile'];

const write = (path, html) => {
  const dir = new URL('.' + path + '/', dist);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), html);
};

for (const p of PUBLIC) write('/' + p, page('/' + p, ...META[p]));
for (const [id, name] of Object.entries(DEPTS)) write('/bolum/' + id, page('/bolum/' + id, `${name} · DersLab`, `${name} bölümü için uygulamalı dersler ve çalışma ortamları.`));
for (const [id, name] of Object.entries(COURSES)) write('/ders/' + id, page('/ders/' + id, `${name} · DersLab`, `${name} dersi: kısa konu anlatımı ve tarayıcıda çalışan uygulama ortamı.`));
for (const p of PRIVATE) write('/' + p, page('/' + p, ...(META[p] || META.home), { noindex: true }));
writeFileSync(new URL('404.html', dist), page('/404', META[404][0], 'Aradığın sayfa bulunamadı.', { noindex: true }));

const today = new Date().toISOString().slice(0, 10);
const urls = [['/', '1.0', 'weekly'], ...PUBLIC.map((p) => ['/' + p + '/', ['bolumler', 'paketler'].includes(p) ? '0.8' : '0.5', 'monthly']), ...Object.keys(DEPTS).map((d) => ['/bolum/' + d + '/', '0.7', 'weekly'])];
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, pr, f]) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><changefreq>${f}</changefreq><priority>${pr}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`prerender: ${PUBLIC.length + Object.keys(DEPTS).length + Object.keys(COURSES).length + PRIVATE.length} sayfa, 404.html, sitemap.xml (${urls.length} adres)`);
