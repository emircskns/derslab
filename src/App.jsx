import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { store } from './store.js';
import { saveUser, getActivity, touchToday, streakOf } from './auth.js';
import { COURSES, DEPARTMENTS } from './content/catalog.js';
import { nameToPath, parsePath, META } from './routes.js';
import { getSettings } from './data.js';
import { pageview, track } from './analytics.js';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './components/Home.jsx';
import Departments from './components/Departments.jsx';
import Dashboard from './components/Dashboard.jsx';
import Department from './components/Department.jsx';
import Course from './components/Course.jsx';
import Pricing from './components/Pricing.jsx';
import AuthModal from './components/AuthModal.jsx';
import Profile from './components/Profile.jsx';
import Community from './components/Community.jsx';
import CookieBanner from './components/CookieBanner.jsx';
import NotFound from './components/NotFound.jsx';
import { Features, About, Faq } from './components/InfoPages.jsx';
import { Privacy, Terms, Cookies } from './components/Legal.jsx';
import { useReveal, Icon } from './components/common.jsx';

const LessonPage = lazy(() => import('./components/LessonPage.jsx'));
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

function setMeta(route) {
  const key = route.page === 'dept' ? 'bolumler' : route.page;
  let [title, desc] = META[key] || META.home;
  if (route.page === 'dept') { const d = DEPARTMENTS.find((x) => x.id === route.id); if (d) title = `${d.title} · DersLab`; }
  if (route.page === 'course' || route.page === 'lesson') { const c = COURSES[route.id]; if (c) title = `${route.page === 'lesson' ? c.lessons[route.index]?.title + ' · ' : ''}${c.title} · DersLab`; }
  document.title = title;
  if (desc) document.querySelector('meta[name=description]')?.setAttribute('content', desc);
  document.querySelector('link[rel=canonical]')?.setAttribute('href', 'https://derslab.tech' + (location.pathname === '/' ? '/' : location.pathname.replace(/\/?$/, '/')));
  const robots = document.querySelector('meta[name=robots]');
  if (robots) robots.content = ['404', 'admin', 'profil', 'derslerim', 'lesson', 'course'].includes(route.page) ? 'noindex, follow' : 'index, follow';
}

const Loading = () => <div className="page loading" aria-live="polite"><span className="spinner" /> Yükleniyor…</div>;

export default function App() {
  const [route, setRoute] = useState(() => parsePath(location.pathname));
  const [user, setUserS] = useState(() => store.get('user', null));
  const [demo, setDemoS] = useState(() => store.get('demo', false));
  const [progress, setProgressS] = useState(() => (user ? store.get('progress_' + user.email, {}) : {}));
  const [activity, setActivity] = useState(() => (user ? getActivity(user.email) : { days: [], best: 0 }));
  const [collapsed, setCollapsedS] = useState(() => store.get('collapsed', false));
  const [menu, setMenu] = useState(false);
  const [auth, setAuth] = useState({ open: false, mode: 'kayit', after: null });
  const [toast, setToast] = useState('');
  const [cookiePrefs, setCookiePrefs] = useState(false);
  const [settings, setSettings] = useState(getSettings);
  const [annClosed, setAnnClosed] = useState(() => store.get('ann_closed', ''));

  const premium = !!(user?.plan && user.plan.until > Date.now());

  const setUser = (u) => {
    setUserS(u);
    store.set('user', u);
    if (u) saveUser(u);
    setProgressS(u ? store.get('progress_' + u.email, {}) : {});
    setActivity(u ? getActivity(u.email) : { days: [], best: 0 });
  };
  const setDemo = (v) => { setDemoS(v); store.set('demo', v); };
  const setCollapsed = (v) => { setCollapsedS(v); store.set('collapsed', v); };
  const notify = (t) => setToast(t);

  const setProgress = useCallback((fn) => setProgressS((p) => {
    const n = typeof fn === 'function' ? fn(p) : fn;
    if (user) store.set('progress_' + user.email, n);
    return n;
  }), [user]);

  const markActive = useCallback(() => { if (user) setActivity(touchToday(user.email)); }, [user]);

  const navigate = useCallback((path, replace = false) => {
    const [p, hash] = path.split('#');
    if (p === location.pathname && !hash) { window.scrollTo(0, 0); setMenu(false); return; }
    history[replace ? 'replaceState' : 'pushState'](null, '', path);
    setRoute(parsePath(p));
    setMenu(false);
    if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 60);
    else window.scrollTo(0, 0);
  }, []);
  const go = useCallback((name) => navigate(nameToPath(name)), [navigate]);

  // geri/ileri tuşu + site içi bağlantılar (sayfa yenilemeden)
  useEffect(() => {
    const onPop = () => { setRoute(parsePath(location.pathname)); setMenu(false); };
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const href = a.getAttribute('href');
      if (!href.startsWith('/') || href.startsWith('//')) return;
      e.preventDefault();
      navigate(href);
    };
    const onSettings = () => setSettings(getSettings());
    window.addEventListener('popstate', onPop);
    document.addEventListener('click', onClick);
    window.addEventListener('settingschange', onSettings);
    return () => { window.removeEventListener('popstate', onPop); document.removeEventListener('click', onClick); window.removeEventListener('settingschange', onSettings); };
  }, [navigate]);

  // /giris ve /kayit bağlantıları pencereyi açar
  useEffect(() => {
    if (route.page === 'giris' || route.page === 'kayit') {
      if (!user) setAuth({ open: true, mode: route.page, after: 'derslerim' });
      navigate(user ? '/derslerim' : '/', true);
    }
  }, [route.page]); // eslint-disable-line

  useEffect(() => { setMeta(route); pageview(location.pathname, document.title); }, [route]);

  // Bölüm seçmemiş eski hesaplar için bölüm penceresi
  useEffect(() => { if (user && !user.deptId) setAuth({ open: true, mode: 'bolum', after: null }); }, [user?.email]); // eslint-disable-line

  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2800); return () => clearTimeout(t); }, [toast]);

  useReveal(route.page + (route.id || '') + (route.index ?? '') + (user ? 1 : 0));

  const requireAuth = (target, mode = 'kayit') => setAuth({ open: true, mode, after: target || null });
  const onAuthed = (u, isNew) => {
    const t = auth.after;
    setUser(u);
    setAuth({ ...auth, open: false });
    track(isNew ? 'sign_up' : 'login', { dept: u.deptId });
    notify(isNew ? 'Hesabın hazır. İyi çalışmalar!' : `Tekrar hoş geldin, ${u.name.split(' ')[0]}`);
    go(t || 'derslerim');
  };
  const logout = () => { setUser(null); notify('Çıkış yapıldı'); go(''); };

  if (route.page === 'admin') return <Suspense fallback={<Loading />}><AdminApp /></Suspense>;

  const streak = streakOf(activity.days);
  const myDept = DEPARTMENTS.find((d) => d.id === user?.deptId) || null;
  const ctx = { user, premium, demo, progress, setProgress, go, requireAuth, markActive, streak, activity, myDept, notify, openDept: () => setAuth({ open: true, mode: 'bolum', after: null }), openCookies: () => setCookiePrefs(true) };

  const r = route;
  let body;
  if (r.page === 'dept' && DEPARTMENTS.find((d) => d.id === r.id)) body = <Department dept={DEPARTMENTS.find((d) => d.id === r.id)} {...ctx} />;
  else if (r.page === 'course' && COURSES[r.id]) body = <Course course={COURSES[r.id]} {...ctx} />;
  else if (r.page === 'lesson' && COURSES[r.id]?.lessons[r.index] && !COURSES[r.id].lessons[r.index].hidden) body = <LessonPage key={r.id + r.index} course={COURSES[r.id]} index={r.index} {...ctx} />;
  else if (r.page === 'home') body = <Home {...ctx} />;
  else if (r.page === 'bolumler') body = <Departments {...ctx} />;
  else if (r.page === 'derslerim') body = <Dashboard {...ctx} />;
  else if (r.page === 'paketler') body = <Pricing {...ctx} setUser={setUser} />;
  else if (r.page === 'topluluk') body = <Community {...ctx} />;
  else if (r.page === 'ozellikler') body = <Features {...ctx} />;
  else if (r.page === 'hakkinda') body = <About {...ctx} />;
  else if (r.page === 'sss') body = <Faq {...ctx} />;
  else if (r.page === 'profil') body = <Profile {...ctx} setUser={setUser} setDemo={setDemo} logout={logout} />;
  else if (r.page === 'gizlilik') body = <Privacy {...ctx} />;
  else if (r.page === 'kullanim-kosullari') body = <Terms {...ctx} />;
  else if (r.page === 'cerez-politikasi') body = <Cookies {...ctx} />;
  else if (r.page === 'giris' || r.page === 'kayit') body = <Home {...ctx} />;
  else body = <NotFound go={go} />;

  const wide = r.page === 'lesson';
  const ann = settings.announcementOn && settings.announcement && annClosed !== settings.announcement;

  return (
    <div className={'shell' + (menu ? ' menu-open' : '') + (collapsed ? ' collapsed' : '')}>
      <a className="skip" href="#icerik" onClick={(e) => { e.preventDefault(); document.getElementById('icerik')?.focus(); }}>İçeriğe geç</a>
      <Sidebar route={r} user={user} premium={premium} go={go} open={menu} setOpen={setMenu} collapsed={collapsed} setCollapsed={setCollapsed} requireAuth={requireAuth} socials={settings.socials} />
      <div className="content">
        {ann && <div className="ann-bar" role="status"><Icon name="spark" size={16} /><span>{settings.announcement}</span><button onClick={() => { setAnnClosed(settings.announcement); store.set('ann_closed', settings.announcement); }} aria-label="Duyuruyu kapat"><Icon name="x" size={16} /></button></div>}
        <Topbar user={user} premium={premium} streak={streak} go={go} requireAuth={requireAuth} logout={logout} setMenu={setMenu} />
        <main id="icerik" tabIndex={-1} key={r.page + (r.id || '') + (r.index ?? '')} className={'main page-anim' + (wide ? ' wide' : '')}>
          <Suspense fallback={<Loading />}>{body}</Suspense>
        </main>
        {!wide && <Footer go={go} demo={demo} setDemo={setDemo} openCookies={() => setCookiePrefs(true)} socials={settings.socials} />}
      </div>
      <AuthModal
        open={auth.open}
        mode={auth.mode}
        setMode={(m) => setAuth({ ...auth, mode: m })}
        onClose={() => setAuth({ ...auth, open: false })}
        onAuthed={onAuthed}
        user={user}
        onUpdate={(u) => { setUser(u); setAuth({ ...auth, open: false }); notify(`Bölümün kaydedildi: ${u.bolum}`); go('derslerim'); }}
      />
      <CookieBanner prefsOpen={cookiePrefs} setPrefsOpen={setCookiePrefs} />
      {toast && <div className="app-toast" role="status"><span className="toast-dot" />{toast}</div>}
    </div>
  );
}
