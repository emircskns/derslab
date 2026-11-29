// Admin girişi: şifrenin kendisi değil, PBKDF2-SHA256 özeti saklanır.
// Bu geçici bir önlemdir: ön yüzdeki her şey herkes tarafından okunabilir.
// Supabase bağlanınca admin yetkisi sunucuda (rol + RLS) kontrol edilecek ve bu dosya kaldırılacak.
// Şifre değiştirmek için: node scripts/admin-hash.mjs YENI_SIFRE
export const ADMIN = {
  user: 'admin',
  salt: 'c47ab618e92abbeb382a47054489e0d7',
  iterations: 210000,
  hash: '55f3010f632f62cf7513ae03119a45c2c9ad21175d08bcf0aab1de02de36e925',
};
