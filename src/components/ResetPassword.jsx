import { useEffect, useState } from 'react';
import { client, updatePassword, niceError } from '../api.js';
import { validators, passwordStrength } from '../security.js';
import { Icon } from './common.jsx';

// E-postadaki "şifreni yenile" bağlantısı buraya gelir. Bağlantı geçici bir oturum açar.
export default function ResetPassword({ go, notify }) {
  const [state, setState] = useState('checking'); // checking | ready | invalid | done
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const strength = passwordStrength(pw);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const sb = await client();
        // bağlantıdaki kod oturuma çevrilene kadar kısa süre bekle
        for (let i = 0; i < 10 && alive; i++) {
          const { data } = await sb.auth.getSession();
          if (data.session) { setState('ready'); return; }
          await new Promise((r) => setTimeout(r, 300));
        }
        if (alive) setState('invalid');
      } catch { if (alive) setState('invalid'); }
    })();
    return () => { alive = false; };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const v = validators.password(pw);
    if (v) return setErr(v);
    if (pw !== pw2) return setErr('Şifreler aynı değil.');
    setBusy(true);
    try { await updatePassword(pw); setState('done'); notify?.('Şifren güncellendi'); }
    catch (x) { setErr(niceError(x)); }
    finally { setBusy(false); }
  };

  return (
    <div className="page">
      <div className="card reset-card">
        {state === 'checking' && <p className="muted"><span className="spinner" /> Bağlantı kontrol ediliyor…</p>}
        {state === 'invalid' && (
          <>
            <h1>Bağlantı geçersiz</h1>
            <p className="muted">Bu şifre yenileme bağlantısının süresi dolmuş ya da daha önce kullanılmış. Giriş ekranındaki “Şifremi unuttum” ile yeni bağlantı isteyebilirsin.</p>
            <button className="btn primary" onClick={() => go('giris')}>Giriş ekranına git</button>
          </>
        )}
        {state === 'ready' && (
          <form onSubmit={submit} noValidate className="auth-modal">
            <h1>Yeni şifre belirle</h1>
            <div className="field">
              <label htmlFor="np1">Yeni şifre <small>(en az 8 karakter, harf ve rakam)</small></label>
              <div className="pw-wrap"><input id="np1" type={show ? 'text' : 'password'} value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} autoComplete="new-password" maxLength={128} /><button type="button" className="pw-eye" onClick={() => setShow(!show)}>{show ? 'Gizle' : 'Göster'}</button></div>
              {pw && <div className={'pw-meter s' + strength.score}><span><i /><i /><i /><i /></span>{strength.label}</div>}
            </div>
            <div className="field">
              <label htmlFor="np2">Yeni şifre (tekrar)</label>
              <input id="np2" type={show ? 'text' : 'password'} value={pw2} onChange={(e) => { setPw2(e.target.value); setErr(''); }} autoComplete="new-password" maxLength={128} />
            </div>
            {err && <p className="form-err" role="alert">{err}</p>}
            <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Bekle…' : 'Şifreyi kaydet'}</button>
          </form>
        )}
        {state === 'done' && (
          <>
            <span className="gate-icon"><Icon name="check" size={26} /></span>
            <h1>Şifren güncellendi</h1>
            <p className="muted">Artık yeni şifrenle giriş yapabilirsin.</p>
            <button className="btn primary" onClick={() => { location.href = '/derslerim'; }}>Derslerime git</button>
          </>
        )}
      </div>
    </div>
  );
}
