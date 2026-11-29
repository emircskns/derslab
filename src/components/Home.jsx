import { useEffect, useState } from 'react';
import { BRAND, PLANS, tl } from '../config.js';
import { DEPARTMENTS, totals } from '../content/catalog.js';
import { Icon, LogoMark } from './common.jsx';
import { FAQ } from './InfoPages.jsx';

const SHOW = [
  { id: 'yazilim', label: 'Yazılım', color: '#C8F03C' },
  { id: 'muhendislik', label: 'Mühendislik', color: '#FFB547' },
  { id: 'saglik', label: 'Sağlık', color: '#FF8A65' },
  { id: 'isletme', label: 'İşletme', color: '#7CC4FF' },
];

function ShowTerminal() {
  return (
    <div className="mock-term">
      <div className="mt-bar"><span className="dots"><i /><i /><i /></span><span>İşletim Sistemleri · Konu 3</span></div>
      <pre>
        <span className="t-prompt">ogrenci@lab:~$</span> ls -l Indirilenler{'\n'}
        -rw-r--r-- 1 ogrenci ogrenci  41 kurulum.sh{'\n'}
        <span className="t-prompt">ogrenci@lab:~$</span> chmod +x Indirilenler/kurulum.sh{'\n'}
        <span className="t-prompt">ogrenci@lab:~$</span> ./Indirilenler/kurulum.sh{'\n'}
        Kurulum basladi{'\n'}
        <span className="t-prompt">ogrenci@lab:~$</span> <span className="caret" />
      </pre>
      <div className="mt-done"><Icon name="check" size={16} /> Görev 4/5 tamam</div>
    </div>
  );
}

function ShowCircuit() {
  return (
    <div className="mock-light">
      <div className="ml-head"><span>Doğru Akım Devreleri · Ohm Kanunu</span><span className="tag ok">Açık</span></div>
      <svg viewBox="0 0 320 170" className="mock-svg" aria-hidden="true">
        <path d="M50 30 H270 V140 H50 Z" fill="none" stroke="#14161F" strokeWidth="3" strokeLinejoin="round" />
        <rect x="38" y="66" width="24" height="40" rx="5" fill="#14161F" />
        <text x="50" y="58" textAnchor="middle" className="ms-lab">9 V</text>
        <rect x="128" y="20" width="64" height="20" rx="6" fill="#FFB547" stroke="#14161F" strokeWidth="2.5" />
        <text x="160" y="58" textAnchor="middle" className="ms-lab">680 Ω</text>
        <circle cx="270" cy="85" r="26" fill="#FF8A65" opacity=".35" />
        <polygon points="259,74 281,74 270,94" fill="#FF8A65" stroke="#14161F" strokeWidth="2.5" />
        <line x1="258" y1="97" x2="282" y2="97" stroke="#14161F" strokeWidth="3" />
      </svg>
      <div className="ml-meter"><div><span>Akım</span><b>9,9 mA</b></div><div><span>Gerilim</span><b>6,79 V</b></div><div><span>LED</span><b>yanıyor</b></div></div>
    </div>
  );
}

function ShowAnatomy() {
  const parts = [
    { x: 92, y: 62, l: 'Sağ kulakçık' }, { x: 196, y: 62, l: 'Sol kulakçık' },
    { x: 100, y: 128, l: 'Sağ karıncık' }, { x: 188, y: 128, l: '?' },
  ];
  return (
    <div className="mock-light">
      <div className="ml-head"><span>Anatomi · Kalbin odacıkları</span><span className="tag">Yakında</span></div>
      <svg viewBox="0 0 300 180" className="mock-svg" aria-hidden="true">
        <path d="M150 24 C110 6 58 18 56 70 C54 116 102 150 150 170 C198 150 246 116 244 70 C242 18 190 6 150 24 Z" fill="#FFE6DD" stroke="#14161F" strokeWidth="3" />
        <path d="M150 28 V166 M62 92 H238" stroke="#14161F" strokeWidth="2" strokeDasharray="5 5" fill="none" />
        {parts.map((p, i) => (
          <g key={i}>
            <rect x={p.x - 46} y={p.y - 13} width="92" height="26" rx="13" fill={p.l === '?' ? '#FFFFFF' : '#FF8A65'} stroke="#14161F" strokeWidth={p.l === '?' ? 2 : 0} strokeDasharray={p.l === '?' ? '4 3' : undefined} />
            <text x={p.x} y={p.y + 5} textAnchor="middle" className="ms-chip">{p.l}</text>
          </g>
        ))}
      </svg>
      <div className="ml-quiz"><span>Boş kutuya hangisi gelir?</span><div><b className="q-ok">Sol karıncık</b><b>Aort</b><b>Septum</b></div></div>
    </div>
  );
}

function ShowLedger() {
  return (
    <div className="mock-light">
      <div className="ml-head"><span>Genel Muhasebe · T-hesap</span><span className="tag">Yakında</span></div>
      <div className="t-acc">
        <div className="ta-name">100 Kasa</div>
        <div className="ta-cols">
          <div><span className="ta-h">Borç</span><span>Sermaye 50.000</span><span>Satış 12.500</span></div>
          <div><span className="ta-h">Alacak</span><span>Kira 8.000</span><span>Maaş 15.000</span></div>
        </div>
        <div className="ta-sum"><span>Borç bakiyesi</span><b>39.500 TL</b></div>
      </div>
      <div className="ml-quiz"><span>Yevmiye kaydını sen yap, mizan kendiliğinden tutsun.</span></div>
    </div>
  );
}

function Showcase() {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % SHOW.length), 5200);
    return () => clearInterval(t);
  }, [hold]);
  const views = [<ShowTerminal key="a" />, <ShowCircuit key="b" />, <ShowAnatomy key="c" />, <ShowLedger key="d" />];
  return (
    <div className="showcase" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="sc-tabs" role="tablist" aria-label="Örnek ortamlar">
        {SHOW.map((s, k) => (
          <button key={s.id} role="tab" aria-selected={i === k} className={i === k ? 'on' : ''} onClick={() => { setI(k); setHold(true); }}>
            <i style={{ background: s.color }} />{s.label}
          </button>
        ))}
      </div>
      <div className="sc-stage" style={{ '--sc': SHOW[i].color }}>{views[i]}</div>
    </div>
  );
}

const STATUS = { active: ['Açık', 'ok'], beta: ['Deneme', 'warn'], soon: ['Yakında', ''] };

export function DeptRow({ d }) {
  const [label, cls] = STATUS[d.status];
  const inner = (
    <>
      <span className="dr-icon" style={{ background: d.color }}><Icon name={d.icon} size={20} /></span>
      <span className="dr-main">
        <span className="dr-top"><strong>{d.title}</strong><span className={'tag ' + cls}>{label}</span></span>
        <small>{d.lab}</small>
      </span>
      {d.status !== 'soon' && <Icon name="arrow" size={18} className="dr-arrow" />}
    </>
  );
  return d.status === 'soon'
    ? <div className="dept-row soon">{inner}</div>
    : <a className="dept-row" href={'#bolum-' + d.id}>{inner}</a>;
}

export default function Home({ go, user, requireAuth }) {
  const t = totals();
  const start = () => (user ? go('dersler') : requireAuth('dersler'));
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-txt">
          <span className="eyebrow"><i />{BRAND.school} · Final dönemi açık</span>
          <h1>Dersi ezberleme, <span className="mark">çalıştır.</span></h1>
          <p className="lead">Yazılımdan sağlığa, mühendislikten işletmeye: her bölüm için kısa konu anlatımı ve hemen yanında uygulamalı çalışma ortamı. Okuyup geçme; yaz, kur, dene, gör.</p>
          <div className="cta">
            <button className="btn dark lg" onClick={start}>{user ? 'Derslerime git' : 'Ücretsiz hesap oluştur'} <Icon name="arrow" size={18} /></button>
            <button className="btn ghost-b lg" onClick={() => go('ozellikler')}>Nasıl çalışır?</button>
          </div>
          <ul className="fields" aria-label="Alanlar">
            {['Yazılım', 'Mühendislik', 'Sağlık', 'İktisat', 'Tasarım', 'Sosyal bilimler', 'Hukuk'].map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
        <Showcase />
      </section>

      <section className="facts" aria-label="Şu an platformda">
        <div><b>{t.depts}</b><span>bölüm açık</span></div>
        <div><b>{t.courses}</b><span>ders</span></div>
        <div><b>{t.lessons}</b><span>konu</span></div>
        <div><b>{t.tasks}</b><span>uygulamalı görev</span></div>
        <div><b>+{t.soon}</b><span>bölüm hazırlanıyor</span></div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <div>
            <h2>Her bölüm için ayrı bir laboratuvar</h2>
            <p className="lead">Her bölümün kendine göre bir pratik ortamı olur: terminal, devre tahtası, anatomi atlası, muhasebe defteri. Bölümler ders notları hazırlandıkça açılıyor.</p>
          </div>
          <a className="more" href="#dersler">Tüm bölümler <Icon name="arrow" size={16} /></a>
        </div>
        <div className="dept-list">
          {DEPARTMENTS.map((d) => <DeptRow key={d.id} d={d} />)}
        </div>
      </section>

      <section className="sec steps">
        <h2>Üç adımda çalış</h2>
        <ol>
          <li><span className="st-n" style={{ background: '#C8F03C' }}>1</span><h3>Konuyu oku</h3><p>Sınavda çıkan kısımlar, kısa ve net. Gereksiz uzatma yok.</p></li>
          <li><span className="st-n" style={{ background: '#7CC4FF' }}>2</span><h3>Ortamda uygula</h3><p>Komutu terminale yaz, kodu çalıştır, devreyi kur, yapıyı etiketle.</p></li>
          <li><span className="st-n" style={{ background: '#FFB547' }}>3</span><h3>Anında geri bildirim al</h3><p>Görev doğruysa işaretlenir. Hatalıysan nedenini Türkçe söyler.</p></li>
        </ol>
      </section>

      <section className="sec feat-rows">
        <div className="feat">
          <div className="feat-txt">
            <span className="kicker" style={{ '--k': '#FF8A65' }}>Türkçe hata açıklaması</span>
            <h3>Hatanı bulur, nedenini anlatır</h3>
            <p>"Parsing failure" yerine "4. satırda noktalı virgül eksik" der. Hangi satır, neden, nasıl düzelir: hepsi açıkça yazılı.</p>
          </div>
          <div className="feat-vis">
            <div className="err-mock"><strong>Hata · satır 4</strong><p>Noktalı virgül (;) eksik gibi görünüyor. C'de her komut ; ile biter.</p></div>
          </div>
        </div>
        <div className="feat rev">
          <div className="feat-txt">
            <span className="kicker" style={{ '--k': '#C8F03C' }}>Günlük seri</span>
            <h3>Her gün biraz, finalde rahat</h3>
            <p>Her gün en az bir görev tamamla, serini büyüt. Profilinde hangi derste ne kadar ilerlediğini gör.</p>
          </div>
          <div className="feat-vis">
            <div className="streak-mock">
              {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((d, k) => <span key={d} className={k < 5 ? 'on' : ''}><i>{k < 5 ? <Icon name="flame" size={14} /> : null}</i>{d}</span>)}
            </div>
          </div>
        </div>
        <div className="feat">
          <div className="feat-txt">
            <span className="kicker" style={{ '--k': '#7CC4FF' }}>Topluluk</span>
            <h3>Takıldığın yeri sor, başkasına yardım et</h3>
            <p>Sadece kayıtlı öğrencilere açık topluluk akışı. Bölümüne göre filtrele, günün sorusunu çöz.</p>
          </div>
          <div className="feat-vis">
            <div className="post-mock">
              <span className="avatar" style={{ background: '#7CC4FF', width: 36, height: 36, fontSize: 13 }}>ÖR</span>
              <div><b>Örnek gönderi</b><p>chmod 755 ile 775 farkını anlatan var mı? <span className="hash">#işletimsistemleri</span></p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="poster" aria-label="DersLab">
        <svg className="poster-lines" viewBox="0 0 700 500" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          <g fill="none" stroke="#C8F03C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M0 120 H200 L260 180 H440 L490 130 H700" opacity=".5" />
            <path d="M40 255 H170 L215 300 H380 L420 255 H470" />
            <path d="M590 255 H700" />
            <path d="M60 420 H280 L330 370 H540 L580 410 H700" opacity=".5" />
            <path d="M360 0 V80 L400 120 V180" opacity=".35" />
          </g>
          <g fill="#14161F" stroke="#C8F03C" strokeWidth="3">
            <circle cx="200" cy="120" r="7" /><circle cx="440" cy="180" r="7" /><circle cx="170" cy="255" r="7" /><circle cx="380" cy="300" r="7" /><circle cx="280" cy="420" r="7" />
          </g>
          <rect x="470" y="215" width="120" height="80" rx="12" fill="#C8F03C" />
          <path d="M503 240 L516 255 L503 270" fill="none" stroke="#14161F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M526 270 H554" fill="none" stroke="#14161F" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <div className="poster-txt">
          <div className="poster-brand"><LogoMark size={64} accent="#C8F03C" ink="#14161F" line="#F2EFE6" tile={false} /><span className="poster-wm">Ders<span>Lab</span></span></div>
          <p className="poster-cmd">&gt; dersi ezberleme, <span>çalıştır_</span></p>
          <p className="poster-sub">Finaller yaklaşıyor. İlk konular kayıtlı herkese ücretsiz.</p>
          <div className="cta">
            <button className="btn lime lg" onClick={start}>{user ? 'Çalışmaya başla' : 'Ücretsiz kayıt ol'}</button>
            <button className="btn outline-light lg" onClick={() => go('paketler')}>Paketleri gör</button>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head">
          <div><h2>Öğrenci bütçesine göre paketler</h2><p className="lead">Her derste ilk konu ücretsiz. Devamı için sana uyan paketi seç.</p></div>
          <a className="more" href="#paketler">Tüm detaylar <Icon name="arrow" size={16} /></a>
        </div>
        <div className="plan-strip">
          {PLANS.map((p) => (
            <a key={p.id} href="#paketler" className={'ps-item' + (p.best ? ' best' : '')}>
              <span className="ps-name">{p.name}{p.best && <span className="tag lime">Önerilen</span>}</span>
              <span className="ps-price">{tl(p.price)}<small>{p.per}</small></span>
              <small className="muted">{p.note}</small>
            </a>
          ))}
        </div>
      </section>

      <section className="sec faq-prev">
        <div className="sec-head"><h2>Sık sorulanlar</h2><a className="more" href="#sss">Tümü <Icon name="arrow" size={16} /></a></div>
        <div className="faq">
          {FAQ.slice(0, 4).map((f) => (
            <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
          ))}
        </div>
      </section>
    </div>
  );
}
