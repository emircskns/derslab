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
    desc: "Hazır okul veritabanında SELECT'ten JOIN'e kadar sorgu yaz.",
    lessons: sqlLessons,
  },
  devre: {
    id: 'devre', dept: 'elk', title: 'Doğru Akım Devreleri', lab: 'circuit', labName: 'Devre tahtası',
    desc: 'Pil, direnç, LED ve anahtarla devre kur; akımı ölç, hatayı bul.',
    lessons: circuitLessons,
  },
};

// status: 'active' (açık) | 'beta' (deneme) | 'soon' (yakında)
export const DEPARTMENTS = [
  { id: 'bp', title: 'Bilgisayar Programcılığı', short: 'Yazılım, veritabanı ve işletim sistemleri.', field: 'Yazılım', status: 'active', color: '#3B6CF6', icon: 'code', courses: ['os', 'c', 'sql'], lab: 'Terminal, kod editörü ve veritabanı' },
  { id: 'elk', title: 'Elektrik', short: 'Devre analizi ve temel elektrik.', field: 'Mühendislik', status: 'beta', color: '#F59E0B', icon: 'bolt', courses: ['devre'], lab: 'Sanal devre tahtası' },
  { id: 'saglik', title: 'Sağlık Bilimleri', field: 'Sağlık', status: 'soon', color: '#F43F5E', icon: 'heart', planned: ['Anatomi', 'Fizyoloji', 'Tıbbi Terminoloji'], lab: 'Etkileşimli anatomi atlası: yapıları etiketle, kendini sına' },
  { id: 'isletme', title: 'İşletme ve Muhasebe', field: 'İktisadi bilimler', status: 'soon', color: '#14B8A6', icon: 'chart', planned: ['Genel Muhasebe', 'Finansal Matematik', 'İktisada Giriş'], lab: 'Yevmiye defteri ve T-hesap simülatörü' },
  { id: 'makine', title: 'Makine ve Mekatronik', field: 'Mühendislik', status: 'soon', color: '#8B5CF6', icon: 'gear', planned: ['Teknik Resim', 'Statik', 'Malzeme Bilgisi'], lab: 'Kuvvet ve moment hesap tahtası' },
  { id: 'mimarlik', title: 'Mimarlık ve İç Mimarlık', field: 'Tasarım', status: 'soon', color: '#06B6D4', icon: 'ruler', planned: ['Teknik Çizim', 'Yapı Bilgisi', 'Mimarlık Tarihi'], lab: 'Ölçekli çizim ve plan okuma alıştırmaları' },
  { id: 'psikoloji', title: 'Psikoloji', field: 'Sosyal bilimler', status: 'soon', color: '#EC4899', icon: 'brain', planned: ['Araştırma Yöntemleri', 'İstatistik', 'Gelişim Psikolojisi'], lab: 'Gerçek veri setiyle istatistik laboratuvarı' },
  { id: 'hukuk', title: 'Hukuk ve Adalet', field: 'Hukuk', status: 'soon', color: '#6366F1', icon: 'scale', planned: ['Anayasa Hukuku', 'Medeni Hukuk', 'Ceza Hukuku'], lab: 'Vaka çözme kartları ve madde eşleştirme' },
];

export const activeDepts = () => DEPARTMENTS.filter((d) => d.status !== 'soon');
export const totals = () => {
  const cs = Object.values(COURSES);
  return {
    depts: activeDepts().length,
    soon: DEPARTMENTS.filter((d) => d.status === 'soon').length,
    courses: cs.length,
    lessons: cs.reduce((s, c) => s + c.lessons.length, 0),
    tasks: cs.reduce((s, c) => s + c.lessons.reduce((t, l) => t + l.tasks.length, 0), 0),
  };
};
