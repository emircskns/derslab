import { BRAND, PLANS, tl } from '../config.js';
import { DEPARTMENTS, totals } from '../content/catalog.js';
import { Icon, IconTile } from './common.jsx';

export const FAQ = [
  { q: 'DersLab ücretsiz mi?', a: `Kayıt ücretsiz ve her derste ilk konu kayıtlı herkese açık. Tüm konular için aylık ${tl(PLANS[0].price)}, dönemlik ${tl(PLANS[1].price)} veya yıllık ${tl(PLANS[2].price)} paketlerinden birini seçebilirsin.` },
  { q: 'Hangi bölümler var?', a: 'Şu an Bilgisayar Programcılığı açık, Elektrik deneme aşamasında. Sağlık Bilimleri, İşletme ve Muhasebe, Makine, Mimarlık, Psikoloji ve Hukuk için içerikler hazırlanıyor.' },
  { q: 'Hocamın notlarıyla aynı mı?', a: 'Hayır. Konu anlatımlarını ders müfredatına göre kendimiz yazıyoruz; hocaların slaytlarını ya da notlarını kopyalamıyoruz. Amaç sınavda çıkan konuları kısa ve uygulamalı anlatmak.' },
  { q: 'Telefondan kullanabilir miyim?', a: 'Evet. Konu anlatımı ve uygulama ortamı telefonda ayrı sekmelerde açılır. Terminal ve kod yazarken klavyeli bir cihaz daha rahattır ama zorunlu değil.' },
  { q: 'Ödemeyi nasıl yapacağım?', a: 'Kredi veya banka kartıyla, güvenli ödeme altyapısı üzerinden. Ödeme sistemi lansmanla birlikte açılacak.' },
  { q: 'Paketimi iptal edebilir miyim?', a: 'Aylık paket her ay yenilenir, istediğin zaman yenilemeyi kapatabilirsin. Dönemlik ve yıllık paketler tek seferlik ödemedir ve süre bitince kendiliğinden sona erer.' },
  { q: 'Davet kodu nasıl çalışıyor?', a: 'Profil sayfandaki kodu arkadaşınla paylaş. Kayıt olurken bu kodu yazarsa ikiniz de 1 hafta Premium kazanırsınız.' },
  { q: 'Bölümüm listede yok, ne yapmalıyım?', a: 'Topluluk sayfasından ya da e-postayla bize yaz. En çok istenen bölümleri öne alıyoruz; ders notlarıyla katkı vermek istersen içerik ekibine de katılabilirsin.' },
];

export function Faq() {
  return (
    <div className="page narrow">
      <header className="page-head"><h1>Sık sorulan sorular</h1><p className="lead">Aradığın cevap yoksa bize yaz: {BRAND.email}</p></header>
      <div className="faq">
        {FAQ.map((f, i) => <details key={f.q} open={i === 0} data-reveal><summary>{f.q}<Icon name="down" size={18} /></summary><p>{f.a}</p></details>)}
      </div>
    </div>
  );
}

const FEATURES = [
  { icon: 'terminal', color: '#3B6CF6', title: 'Gerçek gibi çalışan ortamlar', text: 'Linux terminali, C editörü, SQL veritabanı ve devre tahtası tarayıcında açılır. Kurulum gerekmez.' },
  { icon: 'spark', color: '#F43F5E', title: 'Türkçe hata açıklaması', text: 'Kodun çalışmazsa hangi satırda ve neden hata olduğunu Türkçe, anlaşılır bir dille söyler.' },
  { icon: 'check', color: '#14B8A6', title: 'Otomatik görev kontrolü', text: 'Her konunun görevleri var. Doğru yaptığında görev kendiliğinden işaretlenir, ilerlemen kaydedilir.' },
  { icon: 'flame', color: '#F59E0B', title: 'Günlük seri ve rozetler', text: 'Her gün en az bir görev tamamla, serini koru. Profilinde takvimini ve rozetlerini gör.' },
  { icon: 'users', color: '#8B5CF6', title: 'Öğrencilere özel topluluk', text: 'Takıldığın yeri sor, başkalarına yardım et, günün sorusunu çöz. Sadece kayıtlı öğrencilere açık.' },
  { icon: 'book', color: '#06B6D4', title: 'Sınav odaklı konu anlatımı', text: 'Uzun kitap bölümleri yerine sınavda çıkan kısımlar. Her konunun sonunda "sınav notu" kutuları.' },
];

const LABS = [
  { name: 'Linux terminali', dept: 'Bilgisayar Programcılığı', status: 'Açık', icon: 'terminal', color: '#3B6CF6' },
  { name: 'C kod editörü', dept: 'Bilgisayar Programcılığı', status: 'Açık', icon: 'code', color: '#3B6CF6' },
  { name: 'SQL ortamı', dept: 'Bilgisayar Programcılığı', status: 'Açık', icon: 'db', color: '#3B6CF6' },
  { name: 'Devre tahtası', dept: 'Elektrik', status: 'Deneme', icon: 'wave', color: '#F59E0B' },
  { name: 'Anatomi atlası', dept: 'Sağlık Bilimleri', status: 'Yakında', icon: 'heart', color: '#F43F5E' },
  { name: 'T-hesap ve yevmiye', dept: 'İşletme ve Muhasebe', status: 'Yakında', icon: 'chart', color: '#14B8A6' },
  { name: 'Kuvvet ve moment tahtası', dept: 'Makine', status: 'Yakında', icon: 'gear', color: '#8B5CF6' },
  { name: 'İstatistik laboratuvarı', dept: 'Psikoloji', status: 'Yakında', icon: 'brain', color: '#F59E0B' },
];

export function Features({ go, user, requireAuth }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Özellikler</h1>
        <p className="lead">DersLab, konu anlatımını ve pratiği aynı ekranda birleştirir. Okuduğunu hemen yanında dener, anında geri bildirim alırsın.</p>
      </header>
      <div className="feat-list">
        {FEATURES.map((f) => (
          <div key={f.title} className="card feat-item" data-reveal>
            <IconTile icon={f.icon} color={f.color} size={48} />
            <div><h3>{f.title}</h3><p>{f.text}</p></div>
          </div>
        ))}
      </div>
      <section className="sec">
        <h2>Uygulama ortamları</h2>
        <p className="lead">Her bölüme kendi pratik aracı. Yeni bölümlerle birlikte yeni ortamlar ekleniyor.</p>
        <div className="lab-table">
          {LABS.map((l) => (
            <div key={l.name} className="lt-item" data-reveal>
              <IconTile icon={l.icon} color={l.color} size={40} />
              <span className="lt-name"><strong>{l.name}</strong><small>{l.dept}</small></span>
              <span className={'tag ' + (l.status === 'Açık' ? 'ok' : l.status === 'Deneme' ? 'warn' : '')}>{l.status}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="cta-band">
        <h2>Bir konuyu şimdi dene</h2>
        <p>Kayıt ol, İşletim Sistemleri'nin ilk konusunda terminali aç.</p>
        <button className="btn white lg" onClick={() => (user ? go('konu-os-1') : requireAuth('konu-os-1'))}>Başla</button>
      </section>
    </div>
  );
}

export function About({ go }) {
  const t = totals();
  return (
    <div className="page narrow about">
      <header className="page-head">
        <h1>Hakkında</h1>
        <p className="lead">DersLab, {BRAND.school} öğrencileri tarafından, öğrenciler için kuruldu.</p>
      </header>
      <section className="prose">
        <h2>Neden?</h2>
        <p>Bilgisayar Programcılığı okurken şunu gördük: ders notları okunuyor, ama sınavda istenen şey yapmak. Terminale komut yazmak, kodu çalıştırmak, sorguyu kurmak. Notu okuyup geçmek yetmiyor, denemek gerekiyor.</p>
        <p>DersLab'ı bu yüzden kurduk: konu anlatımı bir yanda, pratik ortamı hemen yanında. Her bölümün kendi laboratuvarı olsun istiyoruz. Yazılımcı için terminal, elektrikçi için devre tahtası, sağlıkçı için anatomi atlası, muhasebeci için yevmiye defteri.</p>
        <h2>Şu an neredeyiz?</h2>
        <ul className="facts-list">
          <li><b>{t.depts}</b> bölüm açık, <b>{t.soon}</b> bölüm hazırlanıyor</li>
          <li><b>{t.courses}</b> ders, <b>{t.lessons}</b> konu, <b>{t.tasks}</b> uygulamalı görev</li>
        </ul>
        <h2>Yol haritası</h2>
        <ol className="roadmap">
          <li><span className="rm-dot" style={{ background: '#3B6CF6' }} /><div><b>Aralık 2026</b><p>Bilgisayar Programcılığı dersleri, Elektrik denemesi, topluluk.</p></div></li>
          <li><span className="rm-dot" style={{ background: '#F59E0B' }} /><div><b>Ocak 2027</b><p>Final dönemi: yeni konular, ödeme sistemi, gerçek hesaplar.</p></div></li>
          <li><span className="rm-dot" style={{ background: '#F43F5E' }} /><div><b>Bahar dönemi</b><p>Sağlık, İşletme ve Muhasebe bölümleri; mobil uygulama.</p></div></li>
          <li><span className="rm-dot" style={{ background: '#14B8A6' }} /><div><b>Sonraki adım</b><p>Yapay zekâ destekli çalışma asistanı.</p></div></li>
        </ol>
        <h2>Bize katıl</h2>
        <p>Bölümünün ders notlarını düzenli tutuyor musun? İçerik ekibimize katılabilirsin. Yazmak için: {BRAND.email}</p>
      </section>
      <div className="cta"><button className="btn primary" onClick={() => go('dersler')}>Derslere göz at</button><button className="btn soft" onClick={() => go('topluluk')}>Topluluğa katıl</button></div>
    </div>
  );
}

export const _depts = DEPARTMENTS;
