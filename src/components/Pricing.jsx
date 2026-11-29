import { useState } from 'react';
import { PLANS, priceFor, tl } from '../config.js';
import { findCoupon, useCoupon as consumeCoupon } from '../data.js';
import { track } from '../analytics.js';
import { Icon } from './common.jsx';

const ROWS = [
  ['Her derste ilk konu', true, true],
  ['Tüm konular ve görevler', false, true],
  ['Terminal, kod, SQL, devre ortamları', 'İlk konuda', true],
  ['Yeni açılan bölümler', false, true],
  ['İlerleme takibi ve günlük seri', true, true],
  ['Topluluk', true, true],
  ['Öncelikli destek', false, true],
];

export default function Pricing({ user, premium, setUser, requireAuth, go }) {
  const [codeIn, setCodeIn] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [msg, setMsg] = useState('');
  const [picked, setPicked] = useState('semester');
  const [done, setDone] = useState(false);

  const apply = (e) => {
    e.preventDefault();
    if (!codeIn.trim()) { setCoupon(null); setMsg('Kupon kodunu yaz.'); return; }
    const r = findCoupon(codeIn);
    if (r.coupon) { setCoupon(r.coupon); setMsg(r.coupon.label || 'Kupon uygulandı'); } else { setCoupon(null); setMsg(r.error); }
  };

  const buy = () => {
    if (!user) return requireAuth('paketler');
    const p = PLANS.find((x) => x.id === picked);
    setUser({ ...user, plan: { id: p.id, name: p.name, until: Date.now() + p.months * 30 * 864e5, paid: priceFor(p.id, coupon), coupon: coupon?.code || null } });
    if (coupon) consumeCoupon(coupon.code);
    track('purchase', { plan: p.id, value: priceFor(p.id, coupon), coupon: coupon?.code || '' });
    setDone(true);
  };

  const plan = PLANS.find((p) => p.id === picked);

  return (
    <div className="page pricing">
      <header className="page-head center">
        <h1>Paketler ve ücretler</h1>
        <p className="lead">Kayıt ücretsiz, her derste ilk konu ücretsiz. Tüm bölümler ve tüm konular için sana uyan paketi seç.</p>
      </header>

      <div className="plans">
        <div className="plan free">
          <h3>Ücretsiz</h3>
          <div className="price"><b>0 TL</b></div>
          <p className="muted">Kayıt ol, her derste ilk konuyu dene.</p>
          {!user ? <button className="btn soft full" onClick={() => requireAuth('dersler')}>Ücretsiz kayıt ol</button> : <span className="tag ok">Hesabın açık</span>}
        </div>
        {PLANS.map((p) => {
          const price = priceFor(p.id, coupon);
          return (
            <button key={p.id} className={'plan' + (picked === p.id ? ' on' : '') + (p.best ? ' best' : '')} onClick={() => setPicked(p.id)} aria-pressed={picked === p.id}>
              {p.best && <span className="tag accent ribbon">Önerilen</span>}
              <h3>{p.name}</h3>
              <div className="price">
                {price !== p.price && <s>{tl(p.price)}</s>}
                <b>{tl(price)}</b><span>{p.per}</span>
              </div>
              <p className="muted">{p.note}</p>
              <span className="pick">{picked === p.id ? <><Icon name="check" size={16} stroke={3} /> Seçildi</> : 'Seç'}</span>
            </button>
          );
        })}
      </div>

      <div className="checkout">
        <form className="coupon" onSubmit={apply}>
          <label htmlFor="cp">Kupon kodu</label>
          <div className="row">
            <input id="cp" value={codeIn} onChange={(e) => setCodeIn(e.target.value)} placeholder="örn: LANSMAN" autoCapitalize="characters" />
            <button className="btn soft" type="submit">Uygula</button>
          </div>
          {msg && <p className={coupon ? 'ok-txt' : 'form-err'}>{msg}</p>}
        </form>
        <div className="summary">
          {premium || done ? (
            <div className="ok-box">Premium aktif, tüm konular açık. <button className="link" onClick={() => go('dersler')}>Derslere git</button></div>
          ) : (
            <>
              <div className="sum-row"><span>{plan.name} paket</span><b>{tl(priceFor(plan.id, coupon))}</b></div>
              <button className="btn primary lg full" onClick={buy}>{user ? 'Paketi başlat' : 'Kayıt ol ve başlat'}</button>
              <p className="muted sm">Önizleme: kartla ödeme (iyzico/PayTR) henüz bağlı değil. Bu buton paketi sadece bu tarayıcıda açar.</p>
            </>
          )}
        </div>
      </div>

      <section className="sec">
        <h2>Neler dahil?</h2>
        <div className="scroll">
          <table className="compare">
            <thead><tr><th>Özellik</th><th>Ücretsiz</th><th>Premium paketler</th></tr></thead>
            <tbody>
              {ROWS.map(([k, a, b]) => (
                <tr key={k}>
                  <td>{k}</td>
                  {[a, b].map((v, i) => <td key={i} className="c">{v === true ? <Icon name="check" size={18} stroke={2.6} className="yes" /> : v === false ? <span className="no">—</span> : v}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="sec invite-band">
        <div>
          <h2>Arkadaşını getir, ikiniz de kazanın</h2>
          <p>Kayıt olurken arkadaşının davet kodunu yazan herkes ve kod sahibi <strong>1 hafta Premium</strong> kazanır. Kodun profil sayfanda.</p>
        </div>
        <button className="btn primary" onClick={() => (user ? go('profil') : requireAuth('profil'))}>Davet kodumu al</button>
      </section>
    </div>
  );
}
