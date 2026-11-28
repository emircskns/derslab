import { osLessons } from './os.js';
import { cLessons } from './c.js';
import { sqlLessons } from './sql.js';
import { circuitLessons } from './circuit.js';

export const COURSES = {
  os: {
    id: 'os', dept: 'bp', title: 'İşletim Sistemleri', lab: 'terminal', labName: 'Linux terminali',
    desc: 'Gerçek bir terminal gibi çalışan ortamda dosya sistemi, izinler ve süreçler.',
    lessons: osLessons,
  },
  c: {
    id: 'c', dept: 'bp', title: 'Programlama Temelleri (C)', lab: 'c', labName: 'C kod editörü',
    desc: 'Kodu yaz, çalıştır; hatanın hangi satırda olduğunu Türkçe öğren.',
    lessons: cLessons,
  },
  sql: {
    id: 'sql', dept: 'bp', title: 'Veritabanı Yönetimi (SQL)', lab: 'sql', labName: 'SQL ortamı',
    desc: 'Hazır okul veritabanında SELECT\'ten JOIN\'e kadar sorgu yaz.',
    lessons: sqlLessons,
  },
  devre: {
    id: 'devre', dept: 'elk', title: 'Doğru Akım Devreleri', lab: 'circuit', labName: 'Devre tahtası',
    desc: 'Pil, direnç, LED ve anahtarla devre kur; akımı ölç, hatayı bul.',
    lessons: circuitLessons,
  },
};

export const DEPARTMENTS = [
  { id: 'bp', title: 'Bilgisayar Programcılığı', short: 'Bilgisayar Prog.', courses: ['os', 'c', 'sql'] },
  { id: 'elk', title: 'Elektrik', short: 'Elektrik', badge: 'Deneme', courses: ['devre'] },
];
