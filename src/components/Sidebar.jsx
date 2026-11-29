import { SOCIAL } from '../config.js';
import { Icon, LogoMark, Wordmark, SocialLinks } from './common.jsx';

export default function Sidebar({ route, user, premium, go, open, setOpen, collapsed, setCollapsed, socials }) {
  const groups = [
    { title: 'Menü', items: [
      { id: 'home', label: 'Ana Sayfa', icon: 'home', href: '' },
      ...(user ? [{ id: 'derslerim', label: 'Derslerim', icon: 'book', href: 'derslerim', match: ['derslerim', 'course', 'lesson'] }] : []),
      { id: 'bolumler', label: 'Bölümler', icon: 'grid', href: 'bolumler', match: ['bolumler', 'dept'] },
      { id: 'topluluk', label: 'Topluluk', icon: 'chat', href: 'topluluk', badge: 'Yeni' },
    ] },
    { title: 'DersLab', items: [
      { id: 'ozellikler', label: 'Özellikler', icon: 'spark', href: 'ozellikler' },
      { id: 'paketler', label: 'Paketler', icon: 'tag', href: 'paketler' },
      { id: 'hakkinda', label: 'Hakkında', icon: 'info', href: 'hakkinda' },
      { id: 'sss', label: 'S.S.S.', icon: 'help', href: 'sss' },
    ] },
  ];
  const isCur = (it) => (it.match || [it.id]).includes(route.page);

  return (
    <>
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <aside className="sidebar" aria-label="Ana menü">
        <div className="side-top">
          <a className="brand" href="/" onClick={(e) => { e.preventDefault(); go(''); }} aria-label="DersLab ana sayfa">
            <LogoMark size={38} /><Wordmark size={22} />
          </a>
          <button className="icon-btn side-close" onClick={() => setOpen(false)} aria-label="Menüyü kapat"><Icon name="x" size={20} /></button>
        </div>
        <nav>
          {groups.map((g) => (
            <div className="nav-group" key={g.title}>
              <div className="nav-title">{g.title}</div>
              {g.items.map((it) => (
                <a key={it.id} href={'/' + it.href} className={'nav-item' + (isCur(it) ? ' cur' : '')} aria-current={isCur(it) ? 'page' : undefined} title={collapsed ? it.label : undefined} onClick={() => setOpen(false)}>
                  <Icon name={it.icon} size={20} />
                  <span className="nav-label">{it.label}</span>
                  {it.badge && <span className="nav-badge">{it.badge}</span>}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          {user && !premium && (
            <div className="upsell">
              <span className="up-icon"><Icon name="rocket" size={20} /></span>
              <strong>Premium'a geç</strong>
              <p>Tüm konular ve ortamlar tek pakette.</p>
              <button className="btn primary sm full" onClick={() => go('paketler')}>Paketleri gör</button>
            </div>
          )}
          <SocialLinks items={SOCIAL} overrides={socials} />
          <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Menüyü genişlet' : 'Menüyü daralt'} title={collapsed ? 'Genişlet' : 'Daralt'}>
            <Icon name={collapsed ? 'right' : 'left'} size={18} /><span className="nav-label">Menüyü daralt</span>
          </button>
        </div>
      </aside>
    </>
  );
}
