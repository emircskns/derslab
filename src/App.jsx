import { useEffect, useState, useCallback } from 'react';
import { store } from './store.js';
import { saveUser, getActivity, touchToday, streakOf } from './auth.js';
import { COURSES, DEPARTMENTS } from './content/catalog.js';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './components/Home.jsx';
import Departments from './components/Departments.jsx';
import Dashboard from './components/Dashboard.jsx';
import Department from './components/Department.jsx';
import Course from './components/Course.jsx';
import LessonPage from './components/LessonPage.jsx';
import Pricing from './components/Pricing.jsx';
import AuthModal from './components/AuthModal.jsx';
import Profile from './components/Profile.jsx';
import Community from './components/Community.jsx';
import { Features, About, Faq } from './components/InfoPages.jsx';
import { useReveal } from './components/common.jsx';

// Rotalar düz hash adlarıdır: #bolumler, #derslerim, #bolum-bp, #ders-os, #konu-os-2, #paketler ...
const PAGES = ['bolumler', 'derslerim', 'paketler', 'topluluk', 'ozellikler', 'hakkinda', 'sss', 'profil', 'giris', 'kayit'];
function parse(hash) {
  const h = hash.replace(/^#/, '');
  let m;
  if ((m = h.match(/^bolum-(\w+)$/))) return { page: 'dept', id: m[1] };
  if ((m = h.match(/^ders-(\w+)$/))) return { page: 'course', id: m[1] };
  if ((m = h.match(/^konu-(\w+)-(\d+)$/))) return { page: 'lesson', id: m[1], index: +m[2] - 1 };
  if (h === 'fiyat') return { page: 'paketler' };
  if (h === 'dersler') return { page: 'bolumler' };
  if (PAGES.includes(h)) return { page: h };
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState(() => parse(location.hash));
  const [user, setUserS] = useState(() => store.get('user', null));
  const [demo, setDemoS] = useState(() => store.get('demo', false));
  const [progress, setProgressS] = useState(() => (user ? store.get('progress_' + user.email, {}) : {}));
  const [activity, setActivity] = useState(() => (user ? getActivity(user.email) : { days: [], best: 0 }));
  const [collapsed, setCollapsedS] = useState(() => store.get('collapsed', false));
  const [menu, setMenu] = useState(false);
  const [auth, setAuth] = useState({ open: false, mode: 'kayit', after: null });
  const [toast, setToast] = useState('');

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

  useEffect(() => {
    const on = () => { setRoute(parse(location.hash)); setMenu(false); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  // #giris / #kayit bağlantıları pencereyi açar
  useEffect(() => {
    if (route.page === 'giris' || route.page === 'kayit') {
      if (!user) setAuth({ open: true, mode: route.page, after: 'derslerim' });
      history.replaceState(null, '', location.pathname);
      setRoute({ page: user ? 'derslerim' : 'home' });
    }
  }, [route.page]); // eslint-disable-line

  // Bölüm seçmemiş eski hesaplar için bölüm penceresi
  useEffect(() => {
    if (user && !user.deptId) setAuth({ open: true, mode: 'bolum', after: null });
  }, [user?.email]); // eslint-disable-line

  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2800); return () => clearTimeout(t); }, [toast]);

  useReveal(route.page + (route.id || '') + (user ? 1 : 0));

  const go = (name) => { if (location.hash.replace('#', '') === name) window.scrollTo(0, 0); else location.hash = name; };
  const requireAuth = (target, mode = 'kayit') => setAuth({ open: true, mode, after: target || null });
  const onAuthed = (u) => {
    const t = auth.after;
    setUser(u);
    setAuth({ ...auth, open: false });
    notify(auth.mode === 'giris' ? `Tekrar hoş geldin, ${u.name.split(' ')[0]}` : 'Hesabın hazır. İyi çalışmalar!');
    go(t || 'derslerim');
  };
  const logout = () => { setUser(null); notify('Çıkış yapıldı'); go(''); };

  const streak = streakOf(activity.days);
  const myDept = DEPARTMENTS.find((d) => d.id === user?.deptId) || null;
  const ctx = { user, premium, demo, progress, setProgress, go, requireAuth, markActive, streak, activity, myDept, notify, openDept: () => setAuth({ open: true, mode: 'bolum', after: null }) };

  const r = route;
  let body;
  if (r.page === 'dept' && DEPARTMENTS.find((d) => d.id === r.id)) body = <Department dept={DEPARTMENTS.find((d) => d.id === r.id)} {...ctx} />;
  else if (r.page === 'course' && COURSES[r.id]) body = <Course course={COURSES[r.id]} {...ctx} />;
  else if (r.page === 'lesson' && COURSES[r.id]?.lessons[r.index]) body = <LessonPage key={r.id + r.index} course={COURSES[r.id]} index={r.index} {...ctx} />;
  else if (r.page === 'bolumler') body = <Departments {...ctx} />;
  else if (r.page === 'derslerim') body = <Dashboard {...ctx} />;
  else if (r.page === 'paketler') body = <Pricing {...ctx} setUser={setUser} />;
  else if (r.page === 'topluluk') body = <Community {...ctx} />;
  else if (r.page === 'ozellikler') body = <Features {...ctx} />;
  else if (r.page === 'hakkinda') body = <About {...ctx} />;
  else if (r.page === 'sss') body = <Faq {...ctx} />;
  else if (r.page === 'profil') body = <Profile {...ctx} setUser={setUser} setDemo={setDemo} logout={logout} />;
  else body = <Home {...ctx} />;

  const wide = r.page === 'lesson';

  return (
    <div className={'shell' + (menu ? ' menu-open' : '') + (collapsed ? ' collapsed' : '')}>
      <Sidebar route={r} user={user} premium={premium} go={go} open={menu} setOpen={setMenu} collapsed={collapsed} setCollapsed={setCollapsed} requireAuth={requireAuth} />
      <div className="content">
        <Topbar user={user} premium={premium} streak={streak} go={go} requireAuth={requireAuth} logout={logout} setMenu={setMenu} collapsed={collapsed} setCollapsed={setCollapsed} />
        <main key={r.page + (r.id || '') + (r.index ?? '')} className={'main page-anim' + (wide ? ' wide' : '')}>{body}</main>
        {!wide && <Footer go={go} demo={demo} setDemo={setDemo} />}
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
      {toast && <div className="app-toast" role="status"><span className="toast-dot" />{toast}</div>}
    </div>
  );
}
