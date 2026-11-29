// Kullanım: node scripts/admin-hash.mjs YENI_SIFRE  → src/admin/credentials.js dosyasını yeniden yazar
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const pw = process.argv[2];
if (!pw || pw.length < 10) { console.error('En az 10 karakterlik bir şifre ver.'); process.exit(1); }
const salt = randomBytes(16).toString('hex');
const iterations = 210000;
const hash = pbkdf2Sync(pw, Buffer.from(salt, 'hex'), iterations, 32, 'sha256').toString('hex');
writeFileSync(new URL('../src/admin/credentials.js', import.meta.url), `// Admin girişi: şifrenin kendisi değil, PBKDF2-SHA256 özeti saklanır.
// Bu geçici bir önlemdir: ön yüzdeki her şey herkes tarafından okunabilir.
// Supabase bağlanınca admin yetkisi sunucuda (rol + RLS) kontrol edilecek ve bu dosya kaldırılacak.
// Şifre değiştirmek için: node scripts/admin-hash.mjs YENI_SIFRE
export const ADMIN = {
  user: 'admin',
  salt: '${salt}',
  iterations: ${iterations},
  hash: '${hash}',
};
`);
console.log('Admin şifresi güncellendi.');
