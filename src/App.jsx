import { useEffect, useState, useCallback } from 'react';
import { store } from './store.js';
import { saveUser, getActivity, touchToday, streakOf } from './auth.js';
import { COURSES, DEPARTMENTS } from './content/catalog.js';
import Sidebar from './components/Sidebar.jsx';
import Footer from './components/Footer.jsx';
import Home from './components/Home.jsx';
import Catalog from './components/Catalog.jsx';
import Department from './components/Department.jsx';
import Course from './components/Course.jsx';
import LessonPage from './components/LessonPage.jsx';
import Pricing from './components/Pricing.jsx';
import AuthPage from './components/AuthPage.jsx';
import Profile from './components/Profile.jsx';
import Community from './components/Community.jsx';
import { Features, About, Faq } from './components/InfoPages.jsx';

// Rotalar düz hash adlarıdır: #dersler, #bolum-bp, #ders-os, #konu-os-2, #paketler, #topluluk ...
function parse(hash) {
  const h = hash.replace(/^#/, '');
  let m;
  if ((m = h.match(/^bolum-(\w+)$/))) return { page: 'dept', id: m[1] };
  if ((m = h.match(/^ders-(\w+)$/))) return { page: 'course', id: m[1] };
  if ((m = h.match(/^konu-(\w+)-(\d+)$/))) return { page: 'lesson', id: m[1], index: +m[2] - 1 };
  if (h === 'fiyat') return { page: 'paketler' };
  if (['dersler', 'paketler', 'topluluk', 'ozellikler', 'hakkinda', 'sss', 'profil', 'giris', 'kayit'].includes(h)) return { page: h };
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState(() => parse(location.hash));
  const [user, setUserS] = useState(() => store.get('user', null));
  const [demo, setDemoS] = useState(() => store.get('demo', false));
  const [progress, setProgressS] = useState(() => (user ? store.get('progress_' + user.email, {}) : {}));
  const [activity, setActivity] = useState(() => (user ? getActivity(user.email) : { days: [], best: 0 }));
  const [after, setAfter] = useState(null); // giriş sonrası dönülecek sayfa
  const [menu, setMenu] = useState(false);

  const premium = !!(user?.plan && user.plan.until > Date.now());

  const setUser = (u) => {
    setUserS(u);
    store.set('user', u);
    if (u) saveUser(u);
    setProgressS(u ? store.get('progress_' + u.email, {}) : {});
    setActivity(u ? getActivity(u.email) : { days: [], best: 0 });
  };
  const setDemo = (v) => { setDemoS(v); store.set('demo', v); };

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

  const go = (name) => { if (location.hash.replace('#', '') === name) window.scrollTo(0, 0); else location.hash = name; };
  const requireAuth = (target, mode = 'kayit') => { setAfter(target || null); go(mode); };
  const onAuthed = (u) => { setUser(u); const t = after; setAfter(null); go(t || 'dersler'); };

  const streak = streakOf(activity.days);
  const ctx = { user, premium, demo, progress, setProgress, go, requireAuth, markActive, streak, activity };

  let body;
  const r = route;
  if (r.page === 'dept' && DEPARTMENTS.find((d) => d.id === r.id)) body = <Department dept={DEPARTMENTS.find((d) => d.id === r.id)} {...ctx} />;
  else if (r.page === 'course' && COURSES[r.id]) body = <Course course={COURSES[r.id]} {...ctx} />;
  else if (r.page === 'lesson' && COURSES[r.id]?.lessons[r.index]) body = <LessonPage key={r.id + r.index} course={COURSES[r.id]} index={r.index} {...ctx} />;
  else if (r.page === 'dersler') body = <Catalog {...ctx} />;
  else if (r.page === 'paketler') body = <Pricing {...ctx} setUser={setUser} />;
  else if (r.page === 'topluluk') body = <Community {...ctx} />;
  else if (r.page === 'ozellikler') body = <Features {...ctx} />;
  else if (r.page === 'hakkinda') body = <About {...ctx} />;
  else if (r.page === 'sss') body = <Faq {...ctx} />;
  else if (r.page === 'giris' || r.page === 'kayit') body = <AuthPage mode={r.page} user={user} onAuthed={onAuthed} go={go} after={after} />;
  else if (r.page === 'profil') body = user ? <Profile {...ctx} setUser={setUser} setDemo={setDemo} /> : <AuthPage mode="giris" onAuthed={onAuthed} go={go} after="profil" />;
  else body = <Home {...ctx} />;

  const wide = r.page === 'lesson';

  return (
    <div className={'shell' + (menu ? ' menu-open' : '')}>
      <Sidebar route={r} user={user} premium={premium} streak={streak} go={go} open={menu} setOpen={setMenu} />
      <div className="content">
        <main className={wide ? 'main wide' : 'main'}>{body}</main>
        {!wide && <Footer go={go} demo={demo} setDemo={setDemo} />}
      </div>
    </div>
  );
}
