import { useEffect, useState } from 'react';
import { PLANS, priceFor, tl } from '../config.js';
import { checkCoupon, createOrder, myOrders, cancelOrder, niceError } from '../api.js';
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

export default function Pricing({ user, premium, refreshUser, requireAuth, go }) {
  const [codeIn, setCodeIn] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [msg, setMsg] = useState('');
  const [picked, setPicked] = useState('semester');
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  // Bekleyen sipariş varsa göster; onaylandıysa profili tazele
  useEffect(() => {
    if (!user) return;
    myOrders().then((o) => {
      setPending(o.find((x) => x.status === 'pending') || null);
      if (o.some((x) => x.status === 'approved') && !premium) refreshUser?.();
    }).catch(() => {});
  }, [user?.id]); // eslint-disable-line

  const apply = async (e) => {
    e.preventDefault();
    if (!codeIn.trim()) { setCoupon(null); setMsg('Kupon kodunu yaz.'); return; }
    if (!/^[A-Za-z0-9]{3,20}$/.test(codeIn.trim())) { setCoupon(null); setMsg('Bu kod geçerli değil.'); return; }
    try {
      const r = await checkCoupon(codeIn);
      if (r.coupon) { setCoupon(r.coupon); setMsg(r.coupon.label || 'Kupon uygulandı'); } else { setCoupon(null); setMsg(r.error); }
    } catch (x) { setCoupon(null); setMsg(niceError(x)); }
  };

  const buy = async () => {
    if (!user) return requireAuth('paketler');
    setBusy(true); setErr('');
    try {
      const o = await createOrder(picked, coupon?.code);
      setPending(o);
      track('begin_checkout', { plan: picked, value: o.price, coupon: coupon?.code || '' });
    } catch (x) { setErr(niceError(x)); }
    finally { setBusy(false); }
  };

  const cancel = async () => {
    try { await cancelOrder(pending.id); setPending(null); } catch (x) { setErr(niceError(x)); }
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
          {!user ? <button className="btn soft full" onClick={() => requireAuth('derslerim')}>Ücretsiz kayıt ol</button> : <span className="tag ok">Hesabın açık</span>}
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
          {premium ? (
            <div className="ok-box">Premium aktif, tüm konular açık. <button className="link" onClick={() => go('derslerim')}>Derslerime git</button></div>
          ) : pending ? (
            <div className="ok-box order-box">
              <b>Talebin alındı: {PLANS.find((x) => x.id === pending.plan_id)?.name} paket, {tl(pending.price)}</b>
              <span>Ödeme bilgileri e-posta adresine gönderilecek. Ödemen onaylanınca Premium hesabında otomatik açılır.</span>
              <button className="link" onClick={cancel}>Talebi iptal et</button>
            </div>
          ) : (
            <>
              <div className="sum-row"><span>{plan.name} paket</span><b>{tl(priceFor(plan.id, coupon))}</b></div>
              <button className="btn primary lg full" onClick={buy} disabled={busy}>{busy ? 'Bekle…' : user ? 'Paketi başlat' : 'Kayıt ol ve başlat'}</button>
              {err && <p className="form-err" role="alert">{err}</p>}
              <p className="muted sm">Kartla online ödeme yakında. Şimdilik talebini oluştur, ödeme bilgilerini e-postayla gönderelim.</p>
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
