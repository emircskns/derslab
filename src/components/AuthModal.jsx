import { useEffect, useState } from 'react';
import { register, login, emailTaken } from '../auth.js';
import { DEPARTMENTS } from '../content/catalog.js';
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

// mode: 'kayit' | 'giris' | 'bolum' (giriş yapmış ama bölüm seçmemiş kullanıcı)
export default function AuthModal({ open, mode, setMode, onClose, onAuthed, user, onUpdate }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ name: '', email: '', password: '', ref: '', deptId: '', sinif: '1', ok: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setErr(''); setStep(mode === 'bolum' ? 2 : 1); } }, [open, mode]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const isReg = mode === 'kayit' || mode === 'bolum';
  const total = 3;

  const next = async (e) => {
    e?.preventDefault();
    setErr('');
    if (mode === 'giris') {
      setBusy(true);
      try { onAuthed(await login(f.email, f.password)); } catch (x) { setErr(x.message); } finally { setBusy(false); }
      return;
    }
    if (step === 1) {
      if (f.name.trim().length < 2) return setErr('Adını ve soyadını yaz.');
      if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Geçerli bir e-posta yaz.');
      if (f.password.length < 6) return setErr('Şifre en az 6 karakter olmalı.');
      if (emailTaken(f.email)) return setErr('Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.');
      return setStep(2);
    }
    if (step === 2) {
      if (!f.deptId) return setErr('Devam etmek için bölümünü seç.');
      return setStep(3);
    }
    if (mode === 'kayit' && !f.ok) return setErr('Devam etmek için kullanım koşullarını onayla.');
    const dept = DEPARTMENTS.find((d) => d.id === f.deptId);
    if (mode === 'bolum') { onUpdate({ ...user, deptId: dept.id, bolum: dept.title, sinif: f.sinif }); return; }
    setBusy(true);
    try {
      const u = await register({ name: f.name, email: f.email, password: f.password, deptId: dept.id, bolum: dept.title, sinif: f.sinif, ref: f.ref });
      onAuthed(u);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={mode === 'bolum' ? undefined : onClose} size={step === 2 && isReg ? 'lg' : 'md'} label={isReg ? 'Kayıt ol' : 'Giriş yap'}>
      <form className="auth-modal" onSubmit={next} noValidate>
        <div className="am-head">
          <LogoMark size={44} />
          {mode === 'giris' && <><h2>Tekrar hoş geldin</h2><p>Hesabına giriş yap, kaldığın yerden devam et.</p></>}
          {isReg && step === 1 && <><h2>Ücretsiz hesap oluştur</h2><p>Bir dakikadan kısa sürer.</p></>}
          {isReg && step === 2 && <><h2>Bölümünü seç</h2><p>Derslerini bölümüne göre hazırlayalım.</p></>}
          {isReg && step === 3 && <><h2>Son bir adım</h2><p>Kaçıncı sınıftasın?</p></>}
        </div>

        {isReg && (
          <div className="stepper" aria-label={`Adım ${step}/${total}`}>
            {[1, 2, 3].map((s) => <span key={s} className={s < step ? 'done' : s === step ? 'cur' : ''} />)}
          </div>
        )}

        <div className="am-body" key={mode + step}>
          {mode === 'giris' && (
            <>
              <label>E-posta<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
              <label>Şifre<input type="password" value={f.password} onChange={set('password')} autoComplete="current-password" /></label>
            </>
          )}
          {isReg && step === 1 && (
            <>
              <label>Ad soyad<input value={f.name} onChange={set('name')} autoComplete="name" /></label>
              <label>E-posta<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
              <label>Şifre<input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" placeholder="En az 6 karakter" /></label>
              <label>Davet kodu <small>(isteğe bağlı)</small><input value={f.ref} onChange={set('ref')} placeholder="örn: MEHMET123" autoCapitalize="characters" /></label>
            </>
          )}
          {isReg && step === 2 && <DeptPicker value={f.deptId} onChange={(id) => { setF({ ...f, deptId: id }); setErr(''); }} />}
          {isReg && step === 3 && (
            <>
              <div className="chips-pick" role="radiogroup" aria-label="Sınıf">
                {SINIF.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={f.sinif === v} className={f.sinif === v ? 'on' : ''} onClick={() => setF({ ...f, sinif: v })}>{l}</button>)}
              </div>
              {mode === 'kayit' && <label className="check"><input type="checkbox" checked={f.ok} onChange={set('ok')} /> <span>Kullanım koşullarını ve gizlilik politikasını okudum, kabul ediyorum.</span></label>}
            </>
          )}
        </div>

        {err && <p className="form-err" role="alert">{err}</p>}

        <div className="am-actions">
          {isReg && step > (mode === 'bolum' ? 2 : 1) && <button type="button" className="btn soft" onClick={() => { setErr(''); setStep(step - 1); }}><Icon name="left" size={16} /> Geri</button>}
          <button className="btn primary grow" type="submit" disabled={busy}>
            {busy ? 'Bekle…' : mode === 'giris' ? 'Giriş yap' : step < 3 ? 'Devam et' : mode === 'bolum' ? 'Kaydet' : 'Hesabımı oluştur'}
            {!busy && <Icon name="arrow" size={16} />}
          </button>
        </div>

        {mode !== 'bolum' && (
          <p className="am-switch">
            {mode === 'giris' ? <>Hesabın yok mu? <button type="button" className="link" onClick={() => setMode('kayit')}>Kayıt ol</button></> : <>Zaten hesabın var mı? <button type="button" className="link" onClick={() => setMode('giris')}>Giriş yap</button></>}
          </p>
        )}
        <p className="am-note">Önizleme: hesap bilgileri şimdilik bu tarayıcıda saklanır.</p>
      </form>
    </Modal>
  );
}
