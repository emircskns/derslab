// Tek dosyalık build'de JS içindeki ham U+FFFD karakterini kaçış dizisine çevirir (bazı barındırma servisleri reddediyor)
const fs = require('fs');
const p = require('path').join(__dirname, '..', 'dist', 'index.html');
const s = fs.readFileSync(p, 'utf8');
fs.writeFileSync(p, s.split('"�"').join('"\\uFFFD"'));
console.log('U+FFFD kalan:', fs.readFileSync(p, 'utf8').split('�').length - 1);
