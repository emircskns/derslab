import { useEffect, useRef, useState } from 'react';

const code = (name) => (name.split(' ')[0] || 'OGR').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) + Math.floor(100 + Math.random() * 900);

export default function AuthModal({ reason, onClose, onDone }) {
  const [f, setF] = useState({ name: '', email: '', pass: '', ref: '' });
  const [err, setErr] = useState('');
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus();
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const submit = (e) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return setErr('Adını yaz.');
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Geçerli bir e-posta yaz.');
    if (f.pass.length < 6) return setErr('Şifre en az 6 karakter olmalı.');
    onDone({ name: f.name.trim(), email: f.email.trim(), ref: f.ref.trim().toUpperCase() || null, code: code(f.name), at: Date.now() });
  };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit} aria-labelledby="auth-h">
        <button type="button" className="x" onClick={onClose} aria-label="Kapat">×</button>
        <h2 id="auth-h">Ücretsiz kayıt ol</h2>
        <p className="muted">{reason || 'İlerlemen kaydedilir ve her derste bir konu daha ücretsiz açılır.'}</p>
        <label>Ad soyad<input ref={first} value={f.name} onChange={set('name')} autoComplete="name" /></label>
        <label>E-posta<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Şifre<input type="password" value={f.pass} onChange={set('pass')} autoComplete="new-password" /></label>
        <label>Davet kodu <small className="muted">(varsa, ikiniz de 1 hafta Premium kazanırsınız)</small><input value={f.ref} onChange={set('ref')} placeholder="örn: MEHMET123" autoCapitalize="characters" /></label>
        {err && <p className="form-err">{err}</p>}
        <button className="btn primary lg full" type="submit">Kayıt ol ve devam et</button>
        <p className="muted sm center">Önizleme: kayıt şimdilik sadece bu tarayıcıda tutulur.</p>
      </form>
    </div>
  );
}
