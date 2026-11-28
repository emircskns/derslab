import { HOME, getNode, normalize, ran } from '../labs/terminal/shell.js';

const node = (s, p) => getNode(s.fs, normalize(p, s.cwd));
const has = (s, p, type) => { const n = node(s, p); return !!n && (!type || n.type === type); };

export const osLessons = [
  {
    id: 'gezinme',
    title: 'Terminale giriş ve dizinlerde gezinme',
    minutes: 10,
    body: `
## Terminal nedir?
Terminal, işletim sistemine **yazarak komut verdiğin** ekrandır. Fareyle klasöre tıklamak yerine komut yazarsın. Sunucuların çoğunda grafik arayüz yoktur, o yüzden bu dersin sınavlarında ve iş hayatında terminal şart.

Sağdaki ekranda her satırın başında \`ogrenci@lab:~$\` yazar:
- **ogrenci** → kullanıcı adın
- **lab** → bilgisayarın adı
- **~** → şu an bulunduğun dizin (\`~\` = ev dizinin, yani \`/home/ogrenci\`)

## Dosya sistemi bir ağaçtır
Linux'ta her şey \`/\` (kök) dizininden başlar: \`/home\`, \`/etc\`, \`/tmp\`...
- **Mutlak yol:** \`/\` ile başlar → \`/home/ogrenci/Belgeler\`
- **Göreli yol:** bulunduğun yere göre → \`Belgeler\`
- \`..\` bir üst dizin, \`.\` bulunduğun dizin

## İlk komutlar
\`\`\`
pwd            # neredeyim?
ls             # burada ne var?
ls -a          # gizli dosyalar dahil (. ile başlayanlar)
cd Belgeler    # Belgeler'e gir
cd ..          # bir üst dizine çık
cd ~           # ev dizinine dön
cat dosya.txt  # dosyayı oku
\`\`\`
**İpucu:** \`Tab\` tuşu dosya adını tamamlar, \`↑\` tuşu önceki komutu getirir.

> Sınav notu: "Göreli ve mutlak yol farkı" ve "gizli dosya nedir" sık çıkan sorulardır.
`,
    tasks: [
      { id: 't1', title: '`pwd` ile hangi dizinde olduğunu öğren', hint: 'Sadece pwd yaz ve Enter\'a bas.', check: (s) => ran(s, 'pwd') },
      { id: 't2', title: '`ls` ile ev dizinindeki klasörleri listele', hint: 'ls yaz.', check: (s) => ran(s, /^ls(\s|$)/) },
      { id: 't3', title: 'Belgeler dizinine gir', hint: 'cd Belgeler', check: (s) => s.cwd === HOME + '/Belgeler' },
      { id: 't4', title: 'notlar.txt dosyasını oku, vize tarihini bul', hint: 'Belgeler içindeyken: cat notlar.txt', check: (s) => ran(s, /^cat\s+.*notlar\.txt/) },
      { id: 't5', title: 'Ev dizinine geri dön', hint: 'cd .. veya cd ~', check: (s) => s.cwd === HOME && s.history.some((h) => h.cmd.startsWith('cd') && h.cmd !== 'cd Belgeler') },
      { id: 't6', title: 'Gizli dosyaları da göster', hint: 'ls -a  (ev dizininde .bashrc görünecek)', check: (s) => ran(s, /^ls\s+.*-[a-z]*a/) },
    ],
  },
  {
    id: 'dosya-islemleri',
    title: 'Dosya ve dizin işlemleri',
    minutes: 15,
    body: `
## Oluşturma
\`\`\`
mkdir odevler            # dizin oluştur
mkdir -p a/b/c           # iç içe dizinleri tek seferde
touch not.txt            # boş dosya oluştur
echo "metin" > not.txt   # dosyaya yaz (içeriği SİLER, üzerine yazar)
echo "ek" >> not.txt     # dosyanın sonuna ekle
\`\`\`
\`>\` ve \`>>\` farkı sınavlarda klasik sorudur: **\`>\` üzerine yazar, \`>>\` ekler.**

## Kopyalama, taşıma, silme
\`\`\`
cp kaynak hedef      # kopyala (kaynak yerinde kalır)
cp -r dizin hedef    # dizini içindekilerle kopyala
mv kaynak hedef      # taşı (kaynak gider)
mv eski.txt yeni.txt # aynı dizinde mv = yeniden adlandırma
rm dosya             # sil
rm -r dizin          # dizini içindekilerle sil
rmdir dizin          # sadece BOŞ dizini siler
\`\`\`
**Dikkat:** Terminalde geri dönüşüm kutusu yok. \`rm\` ile silinen gider.

## Joker karakter (bilgi)
\`*.txt\` → tüm .txt dosyaları anlamına gelir. Gerçek Linux'ta \`rm *.txt\` hepsini siler.
`,
    tasks: [
      { id: 't1', title: 'Ev dizininde `odevler` adında bir dizin oluştur', hint: 'mkdir odevler (önce cd ~ ile ev dizinine dön)', check: (s) => has(s, HOME + '/odevler', 'dir') },
      { id: 't2', title: '`odevler` içinde `hafta1` ve `hafta2` dizinlerini oluştur', hint: 'mkdir odevler/hafta1 odevler/hafta2', check: (s) => has(s, HOME + '/odevler/hafta1', 'dir') && has(s, HOME + '/odevler/hafta2', 'dir') },
      { id: 't3', title: '`odevler/hafta1/not.txt` dosyasına "C dersi" yaz', hint: 'echo "C dersi" > odevler/hafta1/not.txt', check: (s) => (node(s, HOME + '/odevler/hafta1/not.txt')?.content || '').includes('C dersi') },
      { id: 't4', title: '`Belgeler/odev1.c` dosyasını `hafta1` içine kopyala', hint: 'cp Belgeler/odev1.c odevler/hafta1/', check: (s) => has(s, HOME + '/odevler/hafta1/odev1.c', 'file') && has(s, HOME + '/Belgeler/odev1.c', 'file') },
      { id: 't5', title: '`Indirilenler/resim.png` dosyasını Masaustu\'ne taşı', hint: 'mv Indirilenler/resim.png Masaustu/', check: (s) => has(s, HOME + '/Masaustu/resim.png') && !has(s, HOME + '/Indirilenler/resim.png') },
      { id: 't6', title: '`hafta2` dizinini sil', hint: 'Boş olduğu için: rmdir odevler/hafta2', check: (s) => !has(s, HOME + '/odevler/hafta2') && has(s, HOME + '/odevler/hafta1', 'dir') },
    ],
  },
  {
    id: 'izinler',
    title: 'Dosya izinleri ve chmod',
    minutes: 15,
    body: `
## İzinleri okumak
\`ls -l\` çıktısındaki \`-rwxr-xr--\` ifadesi 10 karakterdir:
- 1. karakter: \`-\` dosya, \`d\` dizin
- Sonra 3'lü gruplar: **sahip (u)**, **grup (g)**, **diğerleri (o)**
- \`r\` okuma, \`w\` yazma, \`x\` çalıştırma

## Sayısal gösterim
**r = 4, w = 2, x = 1** → her grup için topla.

| İzin | Hesap | Sayı |
|---|---|---|
| rwx | 4+2+1 | 7 |
| rw- | 4+2 | 6 |
| r-x | 4+1 | 5 |
| r-- | 4 | 4 |

Yani \`chmod 755 betik.sh\` → sahip her şeyi yapar, diğerleri okur ve çalıştırır.
\`chmod 600 gizli.txt\` → sadece sahip okur ve yazar.

## Sembolik gösterim
\`\`\`
chmod +x betik.sh    # herkese çalıştırma izni ekle
chmod u+x betik.sh   # sadece sahibe
chmod o-r dosya      # diğerlerinden okumayı kaldır
\`\`\`
Bir betiği çalıştırmak için: \`./betik.sh\`. Çalıştırma izni yoksa "Erişim engellendi" alırsın.
`,
    tasks: [
      { id: 't1', title: '`Indirilenler` içindeki dosyaların izinlerini ayrıntılı listele', hint: 'ls -l Indirilenler', check: (s) => ran(s, /^(ls\s+.*-[a-z]*l|ll)/) },
      { id: 't2', title: '`kurulum.sh` betiğini çalıştırmayı dene (hata alacaksın)', hint: './Indirilenler/kurulum.sh', check: (s) => s.history.some((h) => /kurulum\.sh$/.test(h.cmd) && h.cmd.startsWith('./') && !h.ok) },
      { id: 't3', title: 'Betiğe çalıştırma izni ver', hint: 'chmod +x Indirilenler/kurulum.sh  veya  chmod 755 ...', check: (s) => { const n = node(s, HOME + '/Indirilenler/kurulum.sh'); return !!n && (parseInt(n.mode[0]) & 1) === 1; } },
      { id: 't4', title: 'Betiği şimdi başarıyla çalıştır', hint: './Indirilenler/kurulum.sh', check: (s) => (s.ran || []).includes(HOME + '/Indirilenler/kurulum.sh') },
      { id: 't5', title: '`Belgeler/notlar.txt` dosyasını sadece senin okuyup yazabileceğin hale getir', hint: 'rw------- = 600 → chmod 600 Belgeler/notlar.txt', check: (s) => node(s, HOME + '/Belgeler/notlar.txt')?.mode === '600' },
    ],
  },
  {
    id: 'surecler',
    title: 'Süreç yönetimi, grep ve pipe',
    minutes: 15,
    body: `
## Süreç (process) nedir?
Çalışan her program bir **süreçtir**. Her sürecin benzersiz bir numarası vardır: **PID**.
\`\`\`
ps          # senin süreçlerin
ps aux      # sistemdeki tüm süreçler (CPU, bellek ile)
kill PID    # süreci sonlandır (SIGTERM)
kill -9 PID # zorla sonlandır (SIGKILL)
\`\`\`
Başka kullanıcının (örneğin root) sürecini öldüremezsin. Bu, işletim sisteminin **koruma** görevidir.

## grep: metin içinde arama
\`\`\`
grep Vize notlar.txt      # "Vize" geçen satırlar
grep -i vize notlar.txt   # büyük/küçük harf duyarsız
\`\`\`

## Pipe ( | ): komutları birbirine bağla
Bir komutun çıktısı diğerinin girdisi olur:
\`\`\`
cat /var/log/syslog | grep kernel
ps aux | grep ogrenci
cat dosya | wc -l          # satır sayısı
\`\`\`
> Sınav notu: Süreç durumları (hazır, çalışıyor, bekliyor) ve PID kavramı mutlaka çıkar.
`,
    tasks: [
      { id: 't1', title: 'Sistemdeki tüm süreçleri listele', hint: 'ps aux', check: (s) => ran(s, /^(ps\s+.*aux|ps\s+-?[aux]+|top)/) },
      { id: 't2', title: 'CPU\'yu %98 kullanan donmuş süreci bul ve sonlandır', hint: 'ps aux çıktısında PID\'ine bak → kill 1337', check: (s) => (s.killed || []).includes('donmus_program') },
      { id: 't3', title: '`/var/log/syslog` içinde "kernel" geçen satırları bul', hint: 'grep kernel /var/log/syslog  veya  cat /var/log/syslog | grep kernel', check: (s) => ran(s, /grep\s+.*kernel/) },
      { id: 't4', title: 'Pipe kullanarak syslog\'daki satır sayısını bul', hint: 'cat /var/log/syslog | wc -l', check: (s) => ran(s, /\|\s*wc\s+-l/) },
    ],
  },
];
