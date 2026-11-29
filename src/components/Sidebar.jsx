import { Icon, LogoMark, Wordmark, Avatar } from './common.jsx';

const GROUPS = [
  { title: 'Keşfet', items: [
    { id: 'home', label: 'Ana Sayfa', icon: 'home', href: '' },
    { id: 'dersler', label: 'Dersler', icon: 'book', href: 'dersler', match: ['dersler', 'dept', 'course', 'lesson'] },
    { id: 'topluluk', label: 'Topluluk', icon: 'users', href: 'topluluk', badge: 'Yeni' },
  ] },
  { title: 'DersLab', items: [
    { id: 'ozellikler', label: 'Özellikler', icon: 'spark', href: 'ozellikler' },
    { id: 'paketler', label: 'Paketler ve Ücretler', icon: 'tag', href: 'paketler' },
    { id: 'hakkinda', label: 'Hakkında', icon: 'info', href: 'hakkinda' },
    { id: 'sss', label: 'S.S.S.', icon: 'help', href: 'sss' },
  ] },
];

export default function Sidebar({ route, user, premium, streak, go, open, setOpen }) {
  const isCur = (it) => (it.match || [it.id]).includes(route.page);
  return (
    <>
      <header className="mobile-bar">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); go(''); }} aria-label="DersLab ana sayfa">
          <LogoMark size={32} /><Wordmark size={21} />
        </a>
        <div className="mb-right">
          {!user && <button className="btn sm dark" onClick={() => go('kayit')}>Kayıt ol</button>}
          {user && <button className="mb-av" onClick={() => go('profil')} aria-label="Profilim"><Avatar user={user} size={34} /></button>}
          <button className="icon-btn" onClick={() => setOpen(!open)} aria-label={open ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={open}>
            <Icon name={open ? 'x' : 'menu'} size={24} />
          </button>
        </div>
      </header>
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <aside className="sidebar" aria-label="Ana menü">
        <a className="brand side-brand" href="#" onClick={(e) => { e.preventDefault(); go(''); }} aria-label="DersLab ana sayfa">
          <LogoMark size={36} /><Wordmark size={23} />
        </a>
        <nav>
          {GROUPS.map((g) => (
            <div className="nav-group" key={g.title}>
              <div className="nav-title">{g.title}</div>
              {g.items.map((it) => (
                <a key={it.id} href={'#' + it.href} className={'nav-item' + (isCur(it) ? ' cur' : '')} aria-current={isCur(it) ? 'page' : undefined}>
                  <Icon name={it.icon} size={19} />
                  <span>{it.label}</span>
                  {it.badge && <span className="nav-badge">{it.badge}</span>}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          {user ? (
            <a href="#profil" className={'me-card' + (route.page === 'profil' ? ' cur' : '')}>
              <Avatar user={user} size={40} />
              <span className="me-txt">
                <strong>{user.name}</strong>
                <small>{premium ? 'Premium üye' : 'Ücretsiz hesap'}</small>
              </span>
              <span className="streak-chip" title="Günlük seri"><Icon name="flame" size={15} />{streak}</span>
            </a>
          ) : (
            <div className="side-cta">
              <p>Hesabını oluştur, her derste ilk konu ücretsiz.</p>
              <button className="btn dark full" onClick={() => go('kayit')}>Ücretsiz kayıt ol</button>
              <button className="btn ghost-b full" onClick={() => go('giris')}>Giriş yap</button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
