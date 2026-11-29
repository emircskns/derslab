import { SOCIAL } from '../config.js';
import { DEPARTMENTS } from '../content/catalog.js';
import { Icon, IconTile, SocialLinks } from './common.jsx';
import { getSettings } from '../data.js';

const STEPS = [
  { icon: 'grid', color: '#3B6CF6', title: 'Bölümünü seç', text: 'Kayıt olurken bölümünü seç, derslerin hazır gelsin.' },
  { icon: 'book', color: '#8B5CF6', title: 'Konuyu oku', text: 'Kısa ve net anlatım. Sadece sınavda işine yarayan kısımlar.' },
  { icon: 'target', color: '#14B8A6', title: 'Uygula, kontrol et', text: 'Aynı ekranda dene. Doğru yaptığında görev tamamlanır.' },
];

const FEATURES = [
  { icon: 'terminal', color: '#3B6CF6', title: 'Uygulama ortamları', text: 'Terminal, kod editörü, veritabanı ve devre tahtası tarayıcında.' },
  { icon: 'spark', color: '#F59E0B', title: 'Anında geri bildirim', text: 'Hata yaptığında nerede ve neden olduğunu Türkçe görürsün.' },
  { icon: 'flame', color: '#F43F5E', title: 'Günlük seri', text: 'Her gün biraz çalış, serini ve ilerlemeni takip et.' },
  { icon: 'chat', color: '#14B8A6', title: 'Topluluk', text: 'Takıldığın yeri sor, diğer öğrencilerle birlikte çalış.' },
];

function HeroVisual() {
  return (
    <div className="hero-vis" aria-hidden="true">
      <div className="hv-window">
        <div className="hv-bar"><i /><i /><i /><span>derslab.tech</span></div>
        <div className="hv-body">
          <div className="hv-text">
            <span className="hv-chip">Konu 2</span>
            <b className="sk w80" /><b className="sk w95" /><b className="sk w70" /><b className="sk w90" />
            <div className="hv-task"><span><Icon name="check" size={14} stroke={3} /></span><b className="sk w60" /></div>
            <div className="hv-task todo"><span>2</span><b className="sk w70" /></div>
          </div>
          <div className="hv-term">
            <p><em>$</em> mkdir odevler</p>
            <p><em>$</em> cd odevler</p>
            <p><em>$</em> ls -l</p>
            <p className="dim">toplam 0</p>
            <p><em>$</em> <span className="caret" /></p>
          </div>
        </div>
      </div>
      <div className="float f1"><span className="fi ok"><Icon name="check" size={16} stroke={3} /></span><div><strong>Görev tamamlandı</strong><small>Dizin oluşturma</small></div></div>
      <div className="float f2"><span className="fi warm"><Icon name="flame" size={16} /></span><div><strong>5 günlük seri</strong><small>Böyle devam</small></div></div>
    </div>
  );
}

export default function Home({ user, go, requireAuth }) {
  const start = () => (user ? go('derslerim') : requireAuth('derslerim'));
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-txt">
          <span className="badge-soft"><Icon name="star" size={14} /> Beykent Üniversitesi öğrencileri için</span>
          <h1>Derslerini <span className="grad">uygulayarak</span> öğren</h1>
          <p className="lead">Konu anlatımı ve uygulama ortamı aynı ekranda. Bölümünü seç, hemen başla.</p>
          <div className="cta">
            <button className="btn primary lg" onClick={start}>{user ? 'Derslerime git' : 'Ücretsiz başla'} <Icon name="arrow" size={18} /></button>
            <a className="text-link" href="#nasil" onClick={(e) => { e.preventDefault(); document.getElementById('nasil')?.scrollIntoView({ behavior: 'smooth' }); }}>Nasıl çalışır? <Icon name="down" size={16} /></a>
          </div>
          <ul className="trust">
            <li><Icon name="check" size={16} stroke={2.6} /> Kayıt ücretsiz</li>
            <li><Icon name="check" size={16} stroke={2.6} /> Her derste ilk konu ücretsiz</li>
            <li><Icon name="check" size={16} stroke={2.6} /> Telefonda da çalışır</li>
          </ul>
        </div>
        <HeroVisual />
      </section>

      <section className="sec" id="nasil">
        <div className="sec-head center" data-reveal>
          <span className="eyebrow">Nasıl çalışır?</span>
          <h2>Üç adımda başla</h2>
        </div>
        <div className="card-row three">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card step-card" data-reveal style={{ '--d': i * 80 + 'ms' }}>
              <span className="step-no">{i + 1}</span>
              <IconTile icon={s.icon} color={s.color} size={52} />
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="sec">
        <div className="sec-head center" data-reveal>
          <span className="eyebrow">Özellikler</span>
          <h2>Çalışmayı kolaylaştıran araçlar</h2>
        </div>
        <div className="card-row four">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="card feat-card" data-reveal style={{ '--d': i * 70 + 'ms' }}>
              <IconTile icon={f.icon} color={f.color} size={48} />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="sec">
        <div className="sec-head center" data-reveal>
          <span className="eyebrow">Bölümler</span>
          <h2>Her bölüme kendi laboratuvarı</h2>
          <p className="lead">Yeni bölümler ders notları hazırlandıkça açılıyor.</p>
        </div>
        <div className="dept-chips" data-reveal>
          {DEPARTMENTS.map((d) => (
            <a key={d.id} href="/bolumler" className={'dchip' + (d.status === 'soon' ? ' soon' : '')}>
              <IconTile icon={d.icon} color={d.color} size={36} />
              <span>{d.title}</span>
              {d.status === 'soon' ? <small>Yakında</small> : <small className="live">Açık</small>}
            </a>
          ))}
        </div>
        <div className="center-btn" data-reveal><a className="text-link" href="/bolumler">Tüm bölümleri gör <Icon name="arrow" size={16} /></a></div>
      </section>

      <section className="sec">
        <div className="cta-card" data-reveal>
          <div>
            <h2>Final haftasına hazır mısın?</h2>
            <p>Ücretsiz hesap aç, ilk konunu bugün bitir.</p>
            <SocialLinks items={SOCIAL} overrides={getSettings().socials} />
          </div>
          <button className="btn white lg" onClick={start}>{user ? 'Derslerime git' : 'Ücretsiz başla'} <Icon name="arrow" size={18} /></button>
        </div>
      </section>
    </div>
  );
}
