import { BRAND, PRICES } from '../config.js';
import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import { LAB_ICON, doneCount } from './common.jsx';

function HeroVisual() {
  return (
    <div className="hero-vis" aria-hidden>
      <div className="hv-term">
        <div className="win-bar"><span className="dots"><i /><i /><i /></span><span className="win-title">ogrenci@lab:~</span></div>
        <pre>
          <span className="t-prompt">ogrenci@lab:~$</span> ls{'\n'}
          <span className="t-dir">Belgeler/</span>  <span className="t-dir">Indirilenler/</span>  <span className="t-dir">odevler/</span>{'\n'}
          <span className="t-prompt">ogrenci@lab:~$</span> chmod +x kurulum.sh{'\n'}
          <span className="t-prompt">ogrenci@lab:~$</span> ./kurulum.sh{'\n'}
          Kurulum basladi{'\n'}
          <span className="t-prompt">ogrenci@lab:~$</span> <span className="caret" />
        </pre>
      </div>
      <div className="hv-err">
        <strong>Hata · satır 4</strong>
        <p>Noktalı virgül (;) eksik gibi görünüyor. C'de her komut ; ile biter.</p>
      </div>
      <div className="hv-circ">
        <svg viewBox="0 0 200 110">
          <path d="M30 20h140v70H30z" fill="none" className="wire" />
          <rect x="22" y="40" width="16" height="30" rx="3" className="hv-batt" />
          <polyline points="80,20 85,12 92,28 99,12 106,28 113,12 118,20" className="zig" />
          <circle cx="170" cy="55" r="16" className="glow" />
          <polygon points="162,46 178,46 170,62" className="led-body on" />
          <line x1="162" y1="64" x2="178" y2="64" className="plate" />
        </svg>
        <span>9,9 mA · LED yanıyor</span>
      </div>
      <div className="hv-note">✓ Görev tamam!</div>
    </div>
  );
}

export default function Home({ go, progress }) {
  return (
    <>
      <section className="hero band">
        <div className="hero-txt">
          <p className="kicker">{BRAND.school} · Final dönemi</p>
          <h1>{BRAND.tagline}</h1>
          <p className="lead">Terminal, C editörü, SQL ve devre tahtasıyla konuyu okuyup hemen uygula. Hatanı anında, Türkçe olarak gör. Finale ezberleyerek değil, yaparak hazırlan.</p>
          <div className="cta">
            <button className="btn primary lg" onClick={() => go('konu-os-1')}>İlk konuya ücretsiz başla</button>
            <button className="btn lg" onClick={() => go('bolum-bp')}>Dersleri gör</button>
          </div>
          <p className="muted sm">Kayıt gerekmez. İlk konu her derste ücretsiz.</p>
        </div>
        <HeroVisual />
      </section>

      <section className="band steps">
        <div className="step"><b>1</b><h3>Kısa konu anlatımı</h3><p>Sınavda çıkan kısımlar, gereksiz uzatma yok.</p></div>
        <div className="step"><b>2</b><h3>Gerçek ortamda uygula</h3><p>Komutu terminale yaz, kodu çalıştır, devreyi kur.</p></div>
        <div className="step"><b>3</b><h3>Anında geri bildirim</h3><p>Görev tamamlanınca işaretlenir, hata yaparsan nedenini söyler.</p></div>
      </section>

      {DEPARTMENTS.map((d) => (
        <section key={d.id} className="band dept-band">
          <div className="band-head">
            <h2>{d.title} {d.badge && <span className="tag">{d.badge}</span>}</h2>
            <a href={'#bolum-' + d.id}>Bölüme git →</a>
          </div>
          <div className="course-grid">
            {d.courses.map((cid) => {
              const c = COURSES[cid];
              const total = c.lessons.reduce((s, l) => s + l.tasks.length, 0);
              const done = c.lessons.reduce((s, l) => s + doneCount(progress, c, l), 0);
              return (
                <a key={cid} href={'#ders-' + cid} className={'course-card lab-' + c.lab}>
                  <span className="cc-icon">{LAB_ICON[c.lab]}</span>
                  <h3>{c.title}</h3>
                  <p>{c.desc}</p>
                  <div className="cc-meta"><span>{c.lessons.length} konu · {total} görev</span><span>{c.labName}</span></div>
                  <div className="bar"><i style={{ width: `${(done / total) * 100}%` }} /></div>
                </a>
              );
            })}
          </div>
        </section>
      ))}

      <section className="band price-teaser">
        <div>
          <h2>Bir Spotify Öğrenci'den ucuz</h2>
          <p className="lead">Aylık {PRICES.monthly} TL ya da dönemlik {PRICES.semester} TL. Her derste ilk konu ücretsiz, kayıt olunca bir konu daha hediye.</p>
        </div>
        <button className="btn primary lg" onClick={() => go('fiyat')}>Fiyatları gör</button>
      </section>
    </>
  );
}
