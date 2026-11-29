import { useEffect, useRef, useState } from 'react';
import { signUp, signIn, sendReset, resendConfirm, niceError } from '../api.js';
import { DEPARTMENTS } from '../content/catalog.js';
import { validators, passwordStrength, formTimer, isBot, rateLimit, lockState, registerFail, clearFails } from '../security.js';
import { Icon, IconTile, LogoMark, Modal } from './common.jsx';

const SINIF = [['hazirlik', 'Hazırlık'], ['1', '1. sınıf'], ['2', '2. sınıf'], ['3', '3. sınıf'], ['4', '4. sınıf']];

export function DeptPicker({ value, onChange }) {
  return (
    <div className="dept-pick" role="radiogroup" aria-label="Bölüm">
      {DEPARTMENTS.map((d) => {
        const soon = d.status === 'soon';
        return (
          <button key={d.id} type="button" role="radio" aria-checked={value === d.id} disabled={soon} className={'dp-item' + (value === d.id ? ' on' : '')} onClick={() => onChange(d.id)}>
            <IconTile icon={d.icon} color={d.color} size={40} />
            <span className="dp-txt"><strong>{d.title}</strong><small>{soon ? 'Yakında açılacak' : d.status === 'beta' ? 'Deneme sürümü' : 'Açık'}</small></span>
            <span className="dp-check"><Icon name="check" size={14} stroke={3} /></span>
          </button>
        );
      })}
    </div>
  );
}

function Field({ id, label, hint, error, children }) {
  return (
    <div className={'field' + (error ? ' has-err' : '')}>
      <label htmlFor={id}>{label}{hint && <small> {hint}</small>}</label>
      {children}
      {error && <p className="field-err" id={id + '-err'}>{error}</p>}
    </div>
  );
}

// mode: 'kayit' | 'giris' | 'sifre' (şifremi unuttum) | 'bolum' (giriş yapmış ama bölüm seçmemiş kullanıcı)
export default function AuthModal({ open, mode, setMode, onClose, onAuthed, user, onUpdate }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ name: '', email: '', password: '', ref: '', deptId: '', sinif: '1', ok: false, website: '' });
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [sent, setSent] = useState(null); // { kind: 'confirm' | 'reset', email }
  const timer = useRef(formTimer());

  useEffect(() => { if (open) { setErr(''); setErrs({}); setSent(null); setStep(mode === 'bolum' ? 2 : 1); timer.current = formTimer(); } }, [open, mode]);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); if (errs[k]) setErrs({ ...errs, [k]: null }); };
  const blur = (k) => () => { const v = validators[k]?.(f[k]); if (mode === 'kayit' && f[k]) setErrs((x) => ({ ...x, [k]: v })); };
  const isReg = mode === 'kayit' || mode === 'bolum';
  const strength = passwordStrength(f.password);
  const aria = (k) => ({ 'aria-invalid': !!errs[k] || undefined, 'aria-describedby': errs[k] ? k + '-err' : undefined });

  const next = async (e) => {
    e?.preventDefault();
    setErr('');
    if (isBot(f.website) || timer.current.tooFast(1200)) { setErr('İstek doğrulanamadı. Lütfen tekrar dene.'); return; }

    if (mode === 'giris') {
      const ev = validators.email(f.email);
      if (ev || !f.password) { setErrs({ email: ev, password: f.password ? null : 'Şifreni yaz.' }); return; }
      const key = 'login_' + f.email.trim().toLowerCase();
      const l = lockState(key);
      if (l.locked) { setErr(`Çok fazla hatalı deneme. ${Math.ceil(l.wait / 60)} dakika sonra tekrar dene.`); return; }
      setBusy(true);
      try {
        const u = await signIn(f.email, f.password);
        clearFails(key);
        if (!u) throw new Error('Profilin bulunamadı. Lütfen destek ekibine yaz.');
        onAuthed(u, false);
      } catch (x) {
        if (!/doğrulamadın/.test(x.message)) registerFail(key);
        setErr(x.message);
      } finally { setBusy(false); }
      return;
    }
    if (mode === 'sifre') {
      const ev = validators.email(f.email);
      if (ev) { setErrs({ email: ev }); return; }
      const rl = rateLimit('reset', 3, 15 * 60 * 1000);
      if (!rl.ok) return setErr(`Çok fazla istek. ${Math.ceil(rl.wait / 60)} dakika sonra tekrar dene.`);
      setBusy(true);
      try { await sendReset(f.email); setSent({ kind: 'reset', email: f.email.trim() }); }
      catch (x) { setErr(niceError(x)); }
      finally { setBusy(false); }
      return;
    }
    if (step === 1) {
      const e1 = { name: validators.name(f.name), email: validators.email(f.email), password: validators.password(f.password), ref: f.ref ? validators.code(f.ref) : null };
      setErrs(e1);
      if (Object.values(e1).some(Boolean)) return;
      return setStep(2);
    }
    if (step === 2) {
      if (!f.deptId) return setErr('Devam etmek için bölümünü seç.');
      return setStep(3);
    }
    if (mode === 'kayit' && !f.ok) return setErr('Devam etmek için Kullanım Koşulları ve Gizlilik Politikası\'nı onayla.');
    const dept = DEPARTMENTS.find((d) => d.id === f.deptId);
    if (mode === 'bolum') {
      setBusy(true);
      try { await onUpdate({ deptId: dept.id, sinif: f.sinif }); } catch (x) { setErr(niceError(x)); } finally { setBusy(false); }
      return;
    }
    const rl = rateLimit('signup', 3, 60 * 60 * 1000);
    if (!rl.ok) return setErr(`Bu cihazdan çok fazla hesap açıldı. ${Math.ceil(rl.wait / 60)} dakika sonra tekrar dene.`);
    setBusy(true);
    try {
      const r = await signUp({ name: f.name.trim().replace(/\s+/g, ' '), email: f.email.trim(), password: f.password, deptId: dept.id, sinif: f.sinif, ref: f.ref });
      if (r.needsConfirm) setSent({ kind: 'confirm', email: f.email.trim() });
      else if (r.user) onAuthed(r.user, true);
      else throw new Error('Hesap oluşturuldu ama profil yüklenemedi. Giriş yapmayı dene.');
    } catch (x) {
      // e-posta zaten kayıtlıysa ilk adıma dön ve alanda göster
      if (/zaten bir hesap/.test(x.message)) { setStep(1); setErrs({ email: x.message }); } else setErr(x.message);
    } finally { setBusy(false); }
  };

  const resend = async () => {
    const rl = rateLimit('resend', 2, 10 * 60 * 1000);
    if (!rl.ok) return setErr(`Biraz bekle. ${Math.ceil(rl.wait / 60)} dakika sonra tekrar gönderebilirsin.`);
    try { await resendConfirm(sent.email); setErr(''); setSent({ ...sent, again: true }); } catch (x) { setErr(niceError(x)); }
  };

  if (sent) {
    return (
      <Modal open={open} onClose={onClose} size="md" label="E-postanı kontrol et">
        <div className="auth-modal sent-box">
          <span className="gate-icon"><Icon name="mail" size={26} /></span>
          <h2>E-postanı kontrol et</h2>
          {sent.kind === 'confirm'
            ? <p><b>{sent.email}</b> adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladığında hesabın açılacak ve derslerine yönlendirileceksin.</p>
            : <p>Bu adrese kayıtlı bir hesap varsa <b>{sent.email}</b> adresine şifre yenileme bağlantısı gönderdik.</p>}
          <p className="muted sm">E-posta birkaç dakika içinde gelmezse gereksiz (spam) klasörüne de bak.</p>
          {sent.again && <p className="ok-txt">Bağlantı tekrar gönderildi.</p>}
          {err && <p className="form-err" role="alert">{err}</p>}
          <div className="am-actions">
            {sent.kind === 'confirm' && <button type="button" className="btn soft" onClick={resend}>Tekrar gönder</button>}
            <button type="button" className="btn primary grow" onClick={() => { setSent(null); setMode('giris'); }}>Giriş ekranına dön</button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={mode === 'bolum' ? undefined : onClose} size={step === 2 && isReg ? 'lg' : 'md'} label={isReg ? 'Kayıt ol' : mode === 'sifre' ? 'Şifremi unuttum' : 'Giriş yap'}>
      <form className="auth-modal" onSubmit={next} noValidate>
        <div className="am-head">
          <LogoMark size={44} />
          {mode === 'giris' && <><h2>Tekrar hoş geldin</h2><p>Hesabına giriş yap, kaldığın yerden devam et.</p></>}
          {mode === 'sifre' && <><h2>Şifreni mi unuttun?</h2><p>E-posta adresini yaz, sana yenileme bağlantısı gönderelim.</p></>}
          {isReg && step === 1 && <><h2>Ücretsiz hesap oluştur</h2><p>Bir dakikadan kısa sürer.</p></>}
          {isReg && step === 2 && <><h2>Bölümünü seç</h2><p>Derslerini bölümüne göre hazırlayalım.</p></>}
          {isReg && step === 3 && <><h2>Son bir adım</h2><p>Kaçıncı sınıftasın?</p></>}
        </div>

        {isReg && (
          <div className="stepper" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-label={`Adım ${step} / 3`}>
            {[1, 2, 3].map((s) => <span key={s} className={s < step ? 'done' : s === step ? 'cur' : ''} />)}
          </div>
        )}

        <div className="am-body" key={mode + step}>
          {mode === 'giris' && (
            <>
              <Field id="li-email" label="E-posta" error={errs.email}><input id="li-email" type="email" inputMode="email" value={f.email} onChange={set('email')} autoComplete="email" maxLength={120} {...aria('email')} /></Field>
              <Field id="li-pw" label="Şifre" error={errs.password}>
                <div className="pw-wrap"><input id="li-pw" type={showPw ? 'text' : 'password'} value={f.password} onChange={set('password')} autoComplete="current-password" maxLength={128} {...aria('password')} /><button type="button" className="pw-eye" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}>{showPw ? 'Gizle' : 'Göster'}</button></div>
              </Field>
              <button type="button" className="link forgot" onClick={() => setMode('sifre')}>Şifremi unuttum</button>
            </>
          )}
          {mode === 'sifre' && (
            <Field id="fp-email" label="E-posta" error={errs.email}><input id="fp-email" type="email" inputMode="email" value={f.email} onChange={set('email')} autoComplete="email" maxLength={120} {...aria('email')} /></Field>
          )}
          {isReg && step === 1 && (
            <>
              <Field id="rg-name" label="Ad soyad" error={errs.name}><input id="rg-name" value={f.name} onChange={set('name')} onBlur={blur('name')} autoComplete="name" maxLength={60} {...aria('name')} /></Field>
              <Field id="rg-email" label="E-posta" error={errs.email}><input id="rg-email" type="email" inputMode="email" value={f.email} onChange={set('email')} onBlur={blur('email')} autoComplete="email" maxLength={120} {...aria('email')} /></Field>
              <Field id="rg-pw" label="Şifre" hint="(en az 8 karakter, harf ve rakam)" error={errs.password}>
                <div className="pw-wrap"><input id="rg-pw" type={showPw ? 'text' : 'password'} value={f.password} onChange={set('password')} onBlur={blur('password')} autoComplete="new-password" maxLength={128} {...aria('password')} /><button type="button" className="pw-eye" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Şifreyi gizle' : 'Şifreyi göster'}>{showPw ? 'Gizle' : 'Göster'}</button></div>
                {f.password && <div className={'pw-meter s' + strength.score} aria-live="polite"><span><i /><i /><i /><i /></span>{strength.label}</div>}
              </Field>
              <Field id="rg-ref" label="Davet kodu" hint="(isteğe bağlı)" error={errs.ref}><input id="rg-ref" value={f.ref} onChange={set('ref')} placeholder="örn: MEHMET123" autoCapitalize="characters" maxLength={20} {...aria('ref')} /></Field>
            </>
          )}
          {isReg && step === 2 && <DeptPicker value={f.deptId} onChange={(id) => { setF({ ...f, deptId: id }); setErr(''); }} />}
          {isReg && step === 3 && (
            <>
              <div className="chips-pick" role="radiogroup" aria-label="Sınıf">
                {SINIF.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={f.sinif === v} className={f.sinif === v ? 'on' : ''} onClick={() => setF({ ...f, sinif: v })}>{l}</button>)}
              </div>
              {mode === 'kayit' && <label className="check"><input type="checkbox" checked={f.ok} onChange={set('ok')} /> <span><a href="/kullanim-kosullari" target="_blank" rel="noopener">Kullanım Koşulları</a>'nı ve <a href="/gizlilik" target="_blank" rel="noopener">Gizlilik Politikası</a>'nı okudum, kabul ediyorum.</span></label>}
            </>
          )}
          {/* Spam koruması: insanlar bu alanı görmez */}
          <input className="hp" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} aria-hidden="true" />
        </div>

        {err && <p className="form-err" role="alert">{err}</p>}

        <div className="am-actions">
          {isReg && step > (mode === 'bolum' ? 2 : 1) && <button type="button" className="btn soft" onClick={() => { setErr(''); setStep(step - 1); }}><Icon name="left" size={16} /> Geri</button>}
          <button className="btn primary grow" type="submit" disabled={busy}>
            {busy ? 'Bekle…' : mode === 'giris' ? 'Giriş yap' : mode === 'sifre' ? 'Bağlantı gönder' : step < 3 ? 'Devam et' : mode === 'bolum' ? 'Kaydet' : 'Hesabımı oluştur'}
            {!busy && <Icon name="arrow" size={16} />}
          </button>
        </div>

        {mode !== 'bolum' && (
          <p className="am-switch">
            {mode === 'sifre' ? <>Şifreni hatırladın mı? <button type="button" className="link" onClick={() => setMode('giris')}>Giriş yap</button></> : mode === 'giris' ? <>Hesabın yok mu? <button type="button" className="link" onClick={() => setMode('kayit')}>Kayıt ol</button></> : <>Zaten hesabın var mı? <button type="button" className="link" onClick={() => setMode('giris')}>Giriş yap</button></>}
          </p>
        )}
      </form>
    </Modal>
  );
}
