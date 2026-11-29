import { useEffect, useRef, useState } from 'react';
import { Icon, Avatar, LogoMark, Wordmark } from './common.jsx';

export default function Topbar({ user, premium, streak, go, requireAuth, logout, setMenu }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); window.removeEventListener('keydown', esc); };
  }, [open]);
  const item = (label, icon, fn) => <button role="menuitem" onClick={() => { setOpen(false); fn(); }}><Icon name={icon} size={18} />{label}</button>;

  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={() => setMenu(true)} aria-label="Menüyü aç"><Icon name="menu" size={22} /></button>
      <a className="brand top-brand" href="#" onClick={(e) => { e.preventDefault(); go(''); }} aria-label="DersLab ana sayfa"><LogoMark size={32} /><Wordmark size={19} /></a>
      <div className="tb-right">
        {user ? (
          <>
            <span className="streak-pill" title="Günlük seri"><Icon name="flame" size={16} />{streak}<span className="hide-sm"> gün</span></span>
            <div className="dd" ref={ref}>
              <button className="dd-trigger" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
                <Avatar user={user} size={34} />
                <span className="dd-name hide-sm">{user.name.split(' ')[0]}</span>
                <Icon name="down" size={16} className={'dd-caret' + (open ? ' up' : '')} />
              </button>
              <div className={'dd-menu' + (open ? ' open' : '')} role="menu">
                <div className="dd-head">
                  <Avatar user={user} size={40} />
                  <div><strong>{user.name}</strong><small>{premium ? 'Premium üye' : 'Ücretsiz hesap'}</small></div>
                </div>
                {item('Derslerim', 'book', () => go('derslerim'))}
                {item('Profilim', 'user', () => go('profil'))}
                {item('Paketler', 'tag', () => go('paketler'))}
                <hr />
                {item('Çıkış yap', 'logout', logout)}
              </div>
            </div>
          </>
        ) : (
          <>
            <button className="btn ghost hide-sm" onClick={() => requireAuth(null, 'giris')}>Giriş yap</button>
            <button className="btn primary" onClick={() => requireAuth(null, 'kayit')}>Ücretsiz başla</button>
          </>
        )}
      </div>
    </header>
  );
}
