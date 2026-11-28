const SKELETON = `#include <stdio.h>

int main() {
    // kodunu buraya yaz

    return 0;
}
`;

export const cLessons = [
  {
    id: 'ilk-program',
    title: 'İlk C programı ve printf',
    minutes: 10,
    body: `
## Bir C programının iskeleti
\`\`\`c
#include <stdio.h>      // printf, scanf için kütüphane

int main() {            // program buradan başlar
    printf("Merhaba\\n"); // ekrana yaz
    return 0;           // 0 = sorunsuz bitti
}
\`\`\`
- \`#include <stdio.h>\` → giriş/çıkış fonksiyonlarını (printf, scanf) programa ekler.
- \`main()\` → her C programında **tam bir tane** olur, çalışma buradan başlar.
- Her komut **\`;\`** ile biter. Unutmak en sık yapılan hatadır.
- \`{ }\` bloğun başını ve sonunu gösterir.

## printf ve kaçış karakterleri
| Yazım | Anlamı |
|---|---|
| \`\\n\` | alt satıra geç |
| \`\\t\` | sekme (tab) |
| \`\\"\` | tırnak işareti |
| \`\\\\\` | ters eğik çizgi |

## Yorum satırları
\`// tek satır\` ve \`/* çok satır */\`. Derleyici yorumları görmez.

> Sağdaki editörde kodu yaz, **Çalıştır** ile dene, **Görevi kontrol et** ile doğrula. Hata yaparsan hangi satırda olduğunu Türkçe söylerim.
`,
    tasks: [
      { id: 't1', title: 'Ekrana tam olarak `Merhaba Dunya` yazdır', hint: 'printf("Merhaba Dunya\\n");', starter: SKELETON, tests: [{ input: '', expected: 'Merhaba Dunya' }] },
      {
        id: 't2', title: 'Hatayı bul: Bu kod çalışmıyor, düzelt', hint: 'İki hata var: bir satırda ; eksik, bir fonksiyonun adı yanlış yazılmış.',
        starter: `#include <stdio.h>

int main() {
    printf("Beykent Universitesi\\n")
    prinf("Bilgisayar Programciligi\\n");
    return 0;
}
`,
        tests: [{ input: '', expected: 'Beykent Universitesi\nBilgisayar Programciligi' }],
      },
      { id: 't3', title: '`C`, `SQL` ve `Linux` kelimelerini alt alta yazdır', hint: 'Tek printf ile: printf("C\\nSQL\\nLinux\\n");', starter: SKELETON, tests: [{ input: '', expected: 'C\nSQL\nLinux' }] },
    ],
  },
  {
    id: 'degiskenler',
    title: 'Değişkenler, veri tipleri ve scanf',
    minutes: 15,
    body: `
## Veri tipleri
| Tip | Ne tutar | printf/scanf |
|---|---|---|
| \`int\` | tam sayı (5, -12) | \`%d\` |
| \`float\` | ondalıklı (3.14) | \`%f\` |
| \`double\` | daha hassas ondalıklı | \`%lf\` |
| \`char\` | tek karakter ('A') | \`%c\` |

\`\`\`c
int yas = 19;
float ort = 2.75;
char harf = 'A';
printf("Yas: %d, Ort: %.2f\\n", yas, ort); // %.2f → virgülden sonra 2 basamak
\`\`\`

## Kullanıcıdan veri almak: scanf
\`\`\`c
int a, b;
scanf("%d %d", &a, &b);   // & = değişkenin adresi
\`\`\`
**\`&\` işaretini unutma!** scanf değeri değişkenin adresine yazar.

## Tam sayı bölmesi tuzağı
\`7 / 2\` sonucu **3**'tür, 3.5 değil. İki tam sayı bölünürse sonuç da tam sayıdır.
Doğrusu: \`7 / 2.0\` veya \`(float)7 / 2\` → 3.5

> **Girdi** kutusuna programın okuyacağı değerleri yaz (örn: \`3 4\`), sonra Çalıştır.
`,
    tasks: [
      { id: 't1', title: 'İki tam sayı oku, `Toplam: X` biçiminde yazdır', hint: 'scanf("%d %d", &a, &b); printf("Toplam: %d\\n", a + b);', starter: SKELETON, tests: [{ input: '3 4', expected: 'Toplam: 7' }, { input: '10 -2', expected: 'Toplam: 8' }, { input: '0 0', expected: 'Toplam: 0' }] },
      { id: 't2', title: 'Yarıçapı oku, dairenin alanını 2 basamakla yazdır (π = 3.14)', hint: 'float r; scanf("%f", &r); printf("%.2f\\n", 3.14 * r * r);', starter: SKELETON, tests: [{ input: '3', expected: '28.26' }, { input: '10', expected: '314.00' }] },
      {
        id: 't3', title: 'Hatayı bul: Ortalama hep yanlış çıkıyor', hint: 'Tam sayı bölmesi! 3 yerine 3.0 ile böl.',
        starter: `#include <stdio.h>

int main() {
    int a, b, c;
    scanf("%d %d %d", &a, &b, &c);
    float ort = (a + b + c) / 3;
    printf("Ortalama: %.2f\\n", ort);
    return 0;
}
`,
        tests: [{ input: '2 3 3', expected: 'Ortalama: 2.67' }, { input: '50 60 75', expected: 'Ortalama: 61.67' }],
      },
    ],
  },
  {
    id: 'kosullar',
    title: 'Koşullar: if, else, karşılaştırma',
    minutes: 15,
    body: `
## if / else
\`\`\`c
if (not >= 50) {
    printf("Gecti\\n");
} else if (not >= 45) {
    printf("Butunleme\\n");
} else {
    printf("Kaldi\\n");
}
\`\`\`

## Karşılaştırma ve mantık operatörleri
| Operatör | Anlamı |
|---|---|
| \`==\` | eşit mi? |
| \`!=\` | eşit değil mi? |
| \`< > <= >=\` | küçük/büyük |
| \`&&\` | VE |
| \`\\|\\|\` | VEYA |
| \`!\` | DEĞİL |

## Klasik sınav tuzağı: = ile ==
- \`x = 5\` → x'e 5 **atar** (ve sonuç her zaman doğru kabul edilir!)
- \`x == 5\` → x 5'e **eşit mi** diye bakar

## Mod operatörü %
\`a % b\` → a'nın b'ye bölümünden kalan. \`n % 2 == 0\` ise sayı çifttir.
`,
    tasks: [
      { id: 't1', title: 'Bir sayı oku, çiftse `Cift`, tekse `Tek` yazdır', hint: 'if (n % 2 == 0)', starter: SKELETON, tests: [{ input: '4', expected: 'Cift' }, { input: '7', expected: 'Tek' }, { input: '0', expected: 'Cift' }] },
      { id: 't2', title: 'Vize ve final oku. Ortalama (vize×0.4 + final×0.6) 50 ve üstüyse `Gecti`, değilse `Kaldi`', hint: 'float ort = v * 0.4 + f * 0.6; if (ort >= 50) ...', starter: SKELETON, tests: [{ input: '70 40', expected: 'Gecti' }, { input: '30 50', expected: 'Kaldi' }, { input: '100 20', expected: 'Gecti' }] },
      {
        id: 't3', title: 'Hatayı bul: Hangi sayıyı girersen gir "Bes" yazıyor', hint: 'Karşılaştırma için = değil == kullanılır.',
        starter: `#include <stdio.h>

int main() {
    int x;
    scanf("%d", &x);
    if (x = 5) {
        printf("Bes\\n");
    } else {
        printf("Bes degil\\n");
    }
    return 0;
}
`,
        tests: [{ input: '3', expected: 'Bes degil' }, { input: '5', expected: 'Bes' }],
      },
    ],
  },
  {
    id: 'donguler',
    title: 'Döngüler: for ve while',
    minutes: 20,
    body: `
## for döngüsü
Kaç kez döneceğini bildiğinde:
\`\`\`c
for (int i = 1; i <= 5; i++) {
    printf("%d ", i);   // 1 2 3 4 5
}
\`\`\`
Üç parça: **başlangıç** (\`i = 1\`) ; **koşul** (\`i <= 5\`) ; **artış** (\`i++\`)

## while döngüsü
Koşul doğru olduğu sürece:
\`\`\`c
int i = 1;
while (i <= 5) {
    printf("%d ", i);
    i++;            // unutursan SONSUZ DÖNGÜ
}
\`\`\`

## Biriktirme (toplam / çarpım)
\`\`\`c
int toplam = 0;
for (int i = 1; i <= n; i++) toplam += i;
\`\`\`
Çarpımda başlangıç değeri **1** olmalı, 0 olursa sonuç hep 0 çıkar.

## break ve continue
- \`break\` → döngüden tamamen çık
- \`continue\` → bu turu atla, sonrakine geç
`,
    tasks: [
      { id: 't1', title: 'N oku, 1\'den N\'e kadar sayıları aralarında boşlukla yazdır', hint: 'for (int i = 1; i <= n; i++) printf("%d ", i);', starter: SKELETON, tests: [{ input: '5', expected: '1 2 3 4 5' }, { input: '1', expected: '1' }] },
      { id: 't2', title: 'N oku, N! (faktöriyel) değerini yazdır', hint: 'int f = 1; for (...) f *= i;  0! = 1 olduğunu unutma.', starter: SKELETON, tests: [{ input: '5', expected: '120' }, { input: '0', expected: '1' }, { input: '10', expected: '3628800' }] },
      {
        id: 't3', title: 'Hatayı bul: Program donuyor (sonsuz döngü)', hint: 'Döngü içinde i hiç artmıyor.',
        starter: `#include <stdio.h>

int main() {
    int n, i = 1, toplam = 0;
    scanf("%d", &n);
    while (i <= n) {
        toplam += i;
    }
    printf("%d\\n", toplam);
    return 0;
}
`,
        tests: [{ input: '4', expected: '10' }, { input: '100', expected: '5050' }],
      },
    ],
  },
];
