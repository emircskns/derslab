import { useState } from 'react';
import { PRICES, COUPONS } from '../config.js';

function priceFor(plan, coupon) {
  const base = PRICES[plan];
  if (!coupon) return base;
  if (coupon.type === 'fixed') return coupon.plan === plan ? coupon.value : base;
  return Math.round(base * (100 - coupon.value)) / 100;
}

export default function Pricing({ user, premium, setPremium, openAuth, go }) {
  const [codeIn, setCodeIn] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [msg, setMsg] = useState('');
  const [picked, setPicked] = useState('semester');
  const [copied, setCopied] = useState(false);

  const apply = (e) => {
    e.preventDefault();
    const c = COUPONS[codeIn.trim().toUpperCase()];
    if (c) { setCoupon(c); setMsg(c.label); } else { setCoupon(null); setMsg('Bu kod geçerli değil.'); }
  };

  const plans = [
    { id: 'monthly', name: 'Aylık', per: '/ ay', note: 'İstediğin zaman bırak.' },
    { id: 'semester', name: 'Dönemlik', per: '/ 4 ay', note: `Ayda ~${Math.round(priceFor('semester', coupon) / 4)} TL. Vizeden finale kadar.`, best: true },
  ];

  const buy = () => {
    if (!user) return openAuth('Satın almadan önce hesap oluştur.');
    setPremium(true);
  };

  return (
    <section className="band pricing">
      <h1>Bir Spotify Öğrenci'den ucuz.</h1>
      <p className="lead">Tüm bölümler, tüm dersler, tüm uygulama ortamları. Her derste ilk konu herkese, ikinci konu kayıt olana ücretsiz.</p>

      <div className="plans">
        {plans.map((p) => {
          const price = priceFor(p.id, coupon);
          const old = PRICES[p.id];
          return (
            <button key={p.id} className={'plan' + (picked === p.id ? ' on' : '') + (p.best ? ' best' : '')} onClick={() => setPicked(p.id)} aria-pressed={picked === p.id}>
              {p.best && <span className="tag hl">En avantajlı</span>}
              <h3>{p.name}</h3>
              <div className="price">
                {price !== old && <s>{old} TL</s>}
                <b>{Number.isInteger(price) ? price : price.toFixed(2)} TL</b><span>{p.per}</span>
              </div>
              <p className="muted">{p.note}</p>
            </button>
          );
        })}
      </div>

      <form className="coupon" onSubmit={apply}>
        <label htmlFor="cp">Kupon kodu</label>
        <div className="row">
          <input id="cp" value={codeIn} onChange={(e) => setCodeIn(e.target.value)} placeholder="örn: LANSMAN" autoCapitalize="characters" />
          <button className="btn" type="submit">Uygula</button>
        </div>
        {msg && <p className={coupon ? 'ok' : 'form-err'}>{msg}</p>}
      </form>

      {premium ? (
        <div className="ok-box big">Premium aktif. Tüm konular açık. <button className="link" onClick={() => go('bolum-bp')}>Derslere dön →</button></div>
      ) : (
        <>
          <button className="btn primary lg" onClick={buy}>{picked === 'semester' ? 'Dönemlik' : 'Aylık'} Premium'u başlat</button>
          <p className="muted sm">Önizleme: ödeme altyapısı (iyzico/PayTR) henüz bağlı değil. Bu buton Premium'u sadece bu tarayıcıda açar.</p>
        </>
      )}

      <div className="invite">
        <h2>Arkadaşını davet et</h2>
        <p>Arkadaşın senin kodunla kayıt olursa <strong>ikiniz de 1 hafta Premium</strong> kazanırsınız.</p>
        {user ? (
          <div className="row">
            <code className="big-code">{user.code}</code>
            <button className="btn" onClick={() => { navigator.clipboard?.writeText(user.code).then(() => setCopied(true), () => {}); }}>{copied ? 'Kopyalandı' : 'Kopyala'}</button>
          </div>
        ) : (
          <button className="btn" onClick={() => openAuth('Davet kodunu almak için kayıt ol.')}>Davet kodumu al</button>
        )}
      </div>
    </section>
  );
}
