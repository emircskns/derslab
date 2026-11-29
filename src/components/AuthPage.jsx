import { useState } from 'react';
import { register, login } from '../auth.js';
import { DEPARTMENTS } from '../content/catalog.js';
import { Icon, LogoMark, Wordmark } from './common.jsx';

export default function AuthPage({ mode, onAuthed, go, after }) {
  const isReg = mode === 'kayit';
  const [f, setF] = useState({ name: '', email: '', password: '', bolum: 'bp', sinif: '1', ref: '', ok: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (isReg) {
      if (f.name.trim().length < 2) return setErr('Adını ve soyadını yaz.');
      if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Geçerli bir e-posta yaz.');
      if (f.password.length < 6) return setErr('Şifre en az 6 karakter olmalı.');
      if (!f.ok) return setErr('Devam etmek için kullanım koşullarını onayla.');
    }
    setBusy(true);
    try {
      const u = isReg
        ? await register({ name: f.name, email: f.email, password: f.password, bolum: DEPARTMENTS.find((d) => d.id === f.bolum)?.title, sinif: f.sinif, ref: f.ref })
        : await login(f.email, f.password);
      onAuthed(u);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-side">
        <div className="brand"><LogoMark size={40} /><Wordmark size={26} /></div>
        <h2>{isReg ? 'Finale yaparak hazırlan.' : 'Kaldığın yerden devam et.'}</h2>
        <ul>
          <li><Icon name="check" size={18} /> Her derste ilk konu ücretsiz</li>
          <li><Icon name="check" size={18} /> Terminal, kod, SQL ve devre ortamları</li>
          <li><Icon name="check" size={18} /> İlerleme takibi ve günlük seri</li>
          <li><Icon name="check" size={18} /> Öğrencilere özel topluluk</li>
        </ul>
        {after && <p className="auth-after">Giriş yapınca seni kaldığın sayfaya geri götüreceğiz.</p>}
      </div>
      <form className="auth-form" onSubmit={submit} noValidate>
        <div className="seg big" role="tablist">
          <button type="button" className={isReg ? 'on' : ''} onClick={() => go('kayit')}>Kayıt ol</button>
          <button type="button" className={!isReg ? 'on' : ''} onClick={() => go('giris')}>Giriş yap</button>
        </div>
        <h1>{isReg ? 'Ücretsiz hesap oluştur' : 'Tekrar hoş geldin'}</h1>
        {isReg && <label>Ad soyad<input value={f.name} onChange={set('name')} autoComplete="name" /></label>}
        <label>E-posta<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Şifre<input type="password" value={f.password} onChange={set('password')} autoComplete={isReg ? 'new-password' : 'current-password'} /></label>
        {isReg && (
          <>
            <div className="row2">
              <label>Bölüm
                <select value={f.bolum} onChange={set('bolum')}>
                  {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.title}{d.status === 'soon' ? ' (yakında)' : ''}</option>)}
                  <option value="diger">Diğer</option>
                </select>
              </label>
              <label>Sınıf
                <select value={f.sinif} onChange={set('sinif')}>
                  {['1', '2', '3', '4'].map((s) => <option key={s} value={s}>{s}. sınıf</option>)}
                  <option value="hazirlik">Hazırlık</option>
                </select>
              </label>
            </div>
            <label>Davet kodu <small>(varsa, ikiniz de 1 hafta Premium kazanırsınız)</small><input value={f.ref} onChange={set('ref')} placeholder="örn: MEHMET123" autoCapitalize="characters" /></label>
            <label className="check"><input type="checkbox" checked={f.ok} onChange={set('ok')} /> Kullanım koşullarını ve gizlilik politikasını okudum, kabul ediyorum.</label>
          </>
        )}
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn dark lg full" type="submit" disabled={busy}>{busy ? 'Bekle…' : isReg ? 'Hesabımı oluştur' : 'Giriş yap'}</button>
        <p className="muted sm center">Önizleme: hesap bilgileri şimdilik sadece bu tarayıcıda saklanır.</p>
      </form>
    </div>
  );
}
