import { node as n } from '../labs/circuit/solver.js';

// Hazır devre: sol kenarda pil, üstte direnç, sağda LED, altta kablolar
const loop = ({ R = 1000, ledReversed = false, gap = false } = {}) => [
  { type: 'wire', a: n(1, 1), b: n(1, 2) },
  { type: 'battery', a: n(1, 2), b: n(1, 3), value: 9 },
  { type: 'wire', a: n(1, 1), b: n(2, 1) },
  { type: 'resistor', a: n(2, 1), b: n(3, 1), value: R },
  { type: 'wire', a: n(3, 1), b: n(4, 1) },
  ledReversed ? { type: 'led', a: n(4, 2), b: n(4, 1) } : { type: 'led', a: n(4, 1), b: n(4, 2) },
  { type: 'wire', a: n(4, 2), b: n(4, 3) },
  { type: 'wire', a: n(4, 3), b: n(3, 3) },
  ...(gap ? [] : [{ type: 'wire', a: n(3, 3), b: n(2, 3) }]),
  { type: 'wire', a: n(2, 3), b: n(1, 3) },
];

const litLeds = (s) => s.comps.filter((c) => c.type === 'led' && !c.burnt && s.sol.on[c.id] && (s.sol.current[c.id] || 0) > 0);
const ledI = (s) => litLeds(s).map((c) => s.sol.current[c.id]);

export const circuitLessons = [
  {
    id: 'basit-devre',
    title: 'Basit devre: pil, direnç ve LED',
    minutes: 10,
    body: `
## Bir devrenin çalışması için
1. Bir **kaynak** (pil): elektronları iten "basınç" = **gerilim (V)**
2. Bir **yük** (LED, lamba): enerjiyi kullanan eleman
3. **Kapalı bir yol**: akımın pilin + ucundan çıkıp − ucuna dönebileceği kesintisiz döngü

Yol bir yerden koparsa **açık devre** olur ve akım akmaz.

## LED'in iki kuralı
- **Yönü var:** Uzun bacak (anot, +) pilin artı tarafına bakmalı. Ters takılırsa akım geçirmez, yanmaz.
- **Akım sınırlanmalı:** LED'i direnç olmadan doğrudan pile bağlarsan çok yüksek akım çeker ve **yanar**. Direnç, akımı güvenli seviyede (yaklaşık 10–20 mA) tutar.

## Tahtayı kullanma
- Üstten bir eleman seç (Kablo, Direnç, LED, Pil…)
- **İki komşu noktaya sırayla dokun**, eleman araya yerleşir
- **Seç / ölç** ile bir elemana dokun: akım ve gerilimini gör

> Önce pili koy, sonra direnç ve LED'i, en son kablolarla döngüyü kapat.
`,
    initial: [],
    tasks: [
      { id: 't1', title: 'Tahtaya bir pil yerleştir', hint: 'Pil aracını seç, dikey iki komşu noktaya dokun.', check: (s) => s.comps.some((c) => c.type === 'battery') },
      { id: 't2', title: 'Pil + direnç + LED ile kapalı bir devre kurup LED\'i yak', hint: 'Döngü: pil (+) → direnç → LED (anot→katot) → kablolar → pil (−). 1 kΩ direnç güvenlidir.', check: (s) => litLeds(s).length > 0 },
      { id: 't3', title: 'Deney: Direnci kablo ile değiştir ve LED\'e ne olduğunu gör', hint: 'Kablo aracını seç ve direncin iki ucuna dokun. Bu deneyde LED yanacak, sonra "Yeni LED tak" diyebilirsin.', check: (s) => s.burnt > 0 || s.comps.some((c) => c.burnt) },
    ],
  },
  {
    id: 'ohm',
    title: 'Ohm Kanunu ile akımı ayarlamak',
    minutes: 15,
    body: `
## Ohm Kanunu
> **V = I × R**
- **V** gerilim (volt, V)
- **I** akım (amper, A) → 1 mA = 0,001 A
- **R** direnç (ohm, Ω) → 1 kΩ = 1000 Ω

Buradan: **I = V / R** ve **R = V / I**

## LED'li devrede hesap
LED yanarken üzerinde yaklaşık **2 V** düşer. Pilin geri kalan gerilimi dirence kalır:
\`\`\`
Dirence kalan gerilim = 9 V − 2 V = 7 V
İstenen akım = 10 mA = 0,010 A
R = 7 / 0,010 = 700 Ω  → en yakın standart değer: 680 Ω
\`\`\`
Direnç **büyüdükçe akım azalır**, LED daha sönük yanar.

## Güç
> **P = V × I**
Direnç ısınır; güç, harcanan enerjinin hızıdır (watt).

> Tahtadaki direnci **Seç / ölç** ile seçip değerini değiştirebilirsin. Sağdaki ölçüm kutusundan akımı izle.
`,
    initial: loop({ R: 1000 }),
    tasks: [
      { id: 't1', title: 'LED akımını 8–12 mA arasına getir', hint: 'R = (9 − 2) / 0,010 ≈ 700 Ω → 680 Ω seç.', check: (s) => ledI(s).some((i) => i >= 0.008 && i <= 0.012) },
      { id: 't2', title: 'LED yanmaya devam etsin ama akım 5 mA\'in altına insin', hint: 'Daha büyük direnç: 2,2 kΩ dene.', check: (s) => ledI(s).some((i) => i > 0 && i < 0.005) },
      { id: 't3', title: 'Direnci 220 Ω yap ve akımın neden tehlike sınırına (30 mA) yaklaştığını gör', hint: 'I = 7 / 240 ≈ 29 mA. Sınıra çok yakın!', check: (s) => ledI(s).some((i) => i > 0.025) },
    ],
  },
  {
    id: 'anahtar',
    title: 'Anahtar: açık ve kapalı devre',
    minutes: 10,
    body: `
## Anahtar ne yapar?
Anahtar, devredeki yolu isteğe bağlı olarak **açar** veya **kapatır**.
- **Kapalı anahtar** → yol tamam, akım akar (kablo gibi davranır)
- **Açık anahtar** → yol kopuk, akım sıfır

## Seri bağlanmalı
Anahtar, kontrol edeceği elemanla **aynı yol üzerinde (seri)** olmalı. Bir kablonun yanına paralel koyarsan akım kablodan geçmeye devam eder ve anahtar hiçbir şeyi kontrol etmez.

## Sınav kavramları
- **Açık devre:** yol kopuk, I = 0
- **Kapalı devre:** yol tamam, akım akar
- **Kısa devre:** akım, yükü atlayıp neredeyse dirençsiz bir yoldan geçer. Çok yüksek akım çekilir, tehlikelidir.

> Bu tahtada alttaki kabloda bir boşluk var. Oraya anahtarı yerleştir.
`,
    initial: loop({ R: 680, gap: true }),
    tasks: [
      { id: 't1', title: 'Alttaki boşluğa bir anahtar yerleştir', hint: 'Anahtar aracını seç, boşluğun iki ucuna dokun.', check: (s) => s.comps.some((c) => c.type === 'switch') },
      { id: 't2', title: 'Anahtar açıkken LED sönük olsun', hint: 'Yeni anahtar açık başlar. LED sönükse görev tamam.', check: (s) => s.comps.some((c) => c.type === 'switch') && s.comps.filter((c) => c.type === 'switch').every((c) => !c.closed) && litLeds(s).length === 0 },
      { id: 't3', title: 'Anahtarı kapatıp LED\'i yak', hint: 'Seç / ölç aracıyla anahtara dokun.', check: (s) => s.comps.some((c) => c.type === 'switch') && s.comps.filter((c) => c.type === 'switch').every((c) => c.closed) && litLeds(s).length > 0 },
    ],
  },
  {
    id: 'seri-paralel',
    title: 'Hatalı devreyi düzelt, seri ve paralel bağlantı',
    minutes: 20,
    body: `
## Seri bağlantı
Elemanlar **tek bir yol** üzerinde art arda bağlıdır.
- Hepsinden **aynı akım** geçer
- Gerilimler toplanır: V = V₁ + V₂ + ...
- Dirençler toplanır: R = R₁ + R₂
- Biri koparsa hepsi söner (eski tip yılbaşı ışıkları)

## Paralel bağlantı
Elemanlar **aynı iki nokta arasında** ayrı kollar halindedir.
- Hepsinin üzerindeki **gerilim aynıdır**
- Kol akımları toplanır: I = I₁ + I₂
- Eşdeğer direnç küçülür: 1/R = 1/R₁ + 1/R₂
- Biri koparsa diğerleri çalışmaya devam eder (evdeki prizler)

## Hata ayıklama listesi
1. Pil var mı, yönü doğru mu?
2. Yol kapalı mı? Kopuk kablo var mı?
3. LED'in yönü doğru mu? (anot → +)
4. Akım sınırlayıcı direnç var mı?

> Bu tahtadaki devrede bir hata var. Önce onu bul.
`,
    initial: loop({ R: 680, ledReversed: true }),
    tasks: [
      { id: 't1', title: 'Hatayı bul: Bu devrede LED yanmıyor, düzelt', hint: 'LED ters takılmış. Seç / ölç ile LED\'e dokun → "Yönünü çevir".', check: (s) => litLeds(s).length > 0 },
      { id: 't2', title: 'İkinci bir LED ekleyip iki LED\'i aynı anda yak', hint: 'Seri: LED\'leri art arda bağla. Paralel: ikinci LED için ayrı bir kol aç (kendi direnciyle).', check: (s) => litLeds(s).length >= 2 },
      { id: 't3', title: 'İki LED yanarken pilden çekilen toplam akım 15 mA\'in altında olsun', hint: 'Seri bağlarsan tek akım iki LED\'den geçer, bu yüzden toplam akım daha az olur.', check: (s) => litLeds(s).length >= 2 && s.sol.battI < 0.015 },
    ],
  },
];
