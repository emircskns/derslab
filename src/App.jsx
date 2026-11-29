import { useEffect, useState, useCallback, useRef, lazy, Suspense } from 'react';
import { store } from './store.js';
import { streakOf, bestStreak, dayKey } from './auth.js';
import * as api from './api.js';
import { COURSES, DEPARTMENTS } from './content/catalog.js';
import { nameToPath, parsePath, META } from './routes.js';
import { getSettings, refreshSiteConfig } from './data.js';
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
const ResetPassword = lazy(() => import('./components/ResetPassword.jsx'));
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
  // Oturum varsa son bilinen profil hemen gösterilir, sunucudan doğrulanınca güncellenir
  const [user, setUserS] = useState(() => (api.hasStoredSession() ? store.get('me', null) : null));
  const [booting, setBooting] = useState(() => api.hasStoredSession());
  const [demo, setDemoS] = useState(() => store.get('demo', false));
  const [progress, setProgressS] = useState({});
  const [days, setDays] = useState([]);
  const [collapsed, setCollapsedS] = useState(() => store.get('collapsed', false));
  const [menu, setMenu] = useState(false);
  const [auth, setAuth] = useState({ open: false, mode: 'kayit', after: null });
  const [toast, setToast] = useState('');
  const [cookiePrefs, setCookiePrefs] = useState(false);
  const [settings, setSettings] = useState(getSettings);
  const [annClosed, setAnnClosed] = useState(() => store.get('ann_closed', ''));

  const premium = !!(user?.plan && user.plan.until > Date.now());
  const demoOn = demo && !!user?.isAdmin; // tüm konuları açma sadece ekip hesaplarında

  const setUser = useCallback((u) => {
    setUserS(u);
    // önbellekte sadece görünen profil bilgisi tutulur (şifre/oturum anahtarı değil)
    store.set('me', u ? { ...u, isAdmin: false } : null);
    if (!u) { setProgressS({}); setDays([]); }
  }, []);

  // Kullanıcının ilerleme ve seri verisini sunucudan yükle
  const loadMine = useCallback(async () => {
    try {
      const [p, d] = await Promise.all([api.loadProgress(), api.loadDays()]);
      setProgressS(p);
      setDays(d);
    } catch (e) { setToast(api.niceError(e)); }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const u = await api.currentUser();
      setUser(u);
      if (u) await loadMine();
      return u;
    } catch (e) {
      setToast(api.niceError(e));
      if (/askıya/.test(e.message)) setUser(null);
      return null;
    } finally { setBooting(false); }
  }, [setUser, loadMine]);

  // Profil alanlarını kaydet (ad, bölüm, sınıf)
  const saveMe = useCallback(async (patch) => {
    if (!user) return;
    await api.updateProfile(user.id, patch);
    const dept = 'deptId' in patch ? DEPARTMENTS.find((d) => d.id === patch.deptId) : null;
    setUser({ ...user, ...patch, ...(dept ? { bolum: dept.title } : {}) });
  }, [user, setUser]);
  const setDemo = (v) => { setDemoS(v); store.set('demo', v); };
  const setCollapsed = (v) => { setCollapsedS(v); store.set('collapsed', v); };
  const notify = (t) => setToast(t);

  // Görev tamamlanınca: ekranda hemen işaretle, arka planda veritabanına yaz
  const setProgress = useCallback((fn) => setProgressS((p) => {
    const n = typeof fn === 'function' ? fn(p) : fn;
    if (user) {
      for (const [k, ids] of Object.entries(n)) {
        const fresh = ids.filter((id) => !(p[k] || []).includes(id));
        if (!fresh.length) continue;
        const [courseId, lessonId] = k.split('/');
        api.saveTasks(courseId, lessonId, fresh).catch((e) => setToast('İlerleme kaydedilemedi: ' + api.niceError(e)));
      }
    }
    return n;
  }), [user]);

  const markActive = useCallback(() => {
    if (!user) return;
    const today = dayKey();
    setDays((d) => {
      if (d.includes(today)) return d;
      api.saveDay(today).catch(() => {});
      return [today, ...d];
    });
  }, [user]);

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

  // Oturum olaylarını dinle (çıkış, şifre yenileme bağlantısı)
  const listening = useRef(false);
  const listen = useCallback(() => {
    if (listening.current || !api.configured) return;
    listening.current = true;
    api.onAuthChange((event) => {
      if (event === 'SIGNED_OUT') setUser(null);
      if (event === 'PASSWORD_RECOVERY') navigate('/sifre-yenile', true);
    }).catch(() => { listening.current = false; });
  }, [setUser, navigate]);

  // Açılışta: site ayarlarını tazele, kayıtlı oturum varsa sunucudan doğrula
  useEffect(() => {
    refreshSiteConfig();
    const onContent = () => setRoute((r) => ({ ...r }));
    window.addEventListener('contentchange', onContent);
    if (api.configured && api.hasStoredSession()) { listen(); refreshUser(); } else setBooting(false);
    return () => window.removeEventListener('contentchange', onContent);
  }, []); // eslint-disable-line

  // Bölüm seçmemiş eski hesaplar için bölüm penceresi
  useEffect(() => { if (user && !user.deptId) setAuth({ open: true, mode: 'bolum', after: null }); }, [user?.id]); // eslint-disable-line

  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2800); return () => clearTimeout(t); }, [toast]);

  useReveal(route.page + (route.id || '') + (route.index ?? '') + (user ? 1 : 0));

  const requireAuth = (target, mode = 'kayit') => setAuth({ open: true, mode, after: target || null });
  const onAuthed = (u, isNew) => {
    const t = auth.after;
    setUser(u);
    loadMine();
    listen();
    setAuth({ ...auth, open: false });
    track(isNew ? 'sign_up' : 'login', { dept: u.deptId });
    notify(isNew ? 'Hesabın hazır. İyi çalışmalar!' : `Tekrar hoş geldin, ${u.name.split(' ')[0]}`);
    go(t || 'derslerim');
  };
  const logout = async () => { await api.signOut(); setUser(null); notify('Çıkış yapıldı'); go(''); };

  if (route.page === 'admin') return <Suspense fallback={<Loading />}><AdminApp /></Suspense>;

  const streak = streakOf(days);
  const activity = { days, best: Math.max(bestStreak(days), streak) };
  const myDept = DEPARTMENTS.find((d) => d.id === user?.deptId) || null;
  const ctx = { user, booting, premium, demo: demoOn, progress, setProgress, go, requireAuth, markActive, streak, activity, myDept, notify, openDept: () => setAuth({ open: true, mode: 'bolum', after: null }), openCookies: () => setCookiePrefs(true) };

  const r = route;
  let body;
  if (r.page === 'dept' && DEPARTMENTS.find((d) => d.id === r.id)) body = <Department dept={DEPARTMENTS.find((d) => d.id === r.id)} {...ctx} />;
  else if (r.page === 'course' && COURSES[r.id]) body = <Course course={COURSES[r.id]} {...ctx} />;
  else if (r.page === 'lesson' && COURSES[r.id]?.lessons[r.index] && !COURSES[r.id].lessons[r.index].hidden) body = <LessonPage key={r.id + r.index} course={COURSES[r.id]} index={r.index} {...ctx} />;
  else if (r.page === 'home') body = <Home {...ctx} />;
  else if (r.page === 'bolumler') body = <Departments {...ctx} />;
  else if (r.page === 'derslerim') body = <Dashboard {...ctx} />;
  else if (r.page === 'paketler') body = <Pricing {...ctx} refreshUser={refreshUser} />;
  else if (r.page === 'topluluk') body = <Community {...ctx} />;
  else if (r.page === 'ozellikler') body = <Features {...ctx} />;
  else if (r.page === 'hakkinda') body = <About {...ctx} />;
  else if (r.page === 'sss') body = <Faq {...ctx} />;
  else if (r.page === 'profil') body = <Profile {...ctx} saveMe={saveMe} setDemo={setDemo} logout={logout} />;
  else if (r.page === 'sifre-yenile') body = <ResetPassword {...ctx} />;
  else if (r.page === 'gizlilik') body = <Privacy {...ctx} />;
  else if (r.page === 'kullanim-kosullari') body = <Terms {...ctx} />;
  else if (r.page === 'cerez-politikasi') body = <Cookies {...ctx} />;
  else if (r.page === 'giris' || r.page === 'kayit') body = <Home {...ctx} />;
  else body = <NotFound go={go} />;
  // oturum doğrulanırken korumalı sayfalarda "giriş yap" ekranı yanıp sönmesin
  if (booting && !user && ['derslerim', 'profil', 'course', 'lesson', 'topluluk'].includes(r.page)) body = <Loading />;

  const wide = r.page === 'lesson';
  const ann = settings.announcementOn && settings.announcement && annClosed !== settings.announcement;

  return (
    <div className={'shell' + (menu ? ' menu-open' : '') + (collapsed ? ' collapsed' : '')}>
      <a className="skip" href="#icerik" onClick={(e) => { e.preventDefault(); document.getElementById('icerik')?.focus(); }}>İçeriğe geç</a>
      <Sidebar route={r} user={user} premium={premium} go={go} open={menu} setOpen={setMenu} collapsed={collapsed} setCollapsed={setCollapsed} requireAuth={requireAuth} socials={settings.socials} />
      <div className="content">
        {ann && (
          <div className="ann-bar" role="region" aria-label="Duyuru">
            <span className="ann-ic"><Icon name="spark" size={16} /></span>
            <p className="sr">{settings.announcement}</p>
            {/* kayan yazı: sağdan sola, üzerine gelince durur */}
            <div className="ann-track" aria-hidden="true">
              <div className="ann-move" style={{ animationDuration: `${Math.max(18, settings.announcement.length * 0.45)}s` }}>
                {[0, 1].map((g) => <span key={g} className="ann-group">{[0, 1, 2].map((i) => <span key={i} className="ann-item">{settings.announcement}</span>)}</span>)}
              </div>
            </div>
            <button onClick={() => { setAnnClosed(settings.announcement); store.set('ann_closed', settings.announcement); }} aria-label="Duyuruyu kapat"><Icon name="x" size={16} /></button>
          </div>
        )}
        <Topbar user={user} premium={premium} streak={streak} go={go} requireAuth={requireAuth} logout={logout} setMenu={setMenu} />
        <main id="icerik" tabIndex={-1} key={r.page + (r.id || '') + (r.index ?? '')} className={'main page-anim' + (wide ? ' wide' : '')}>
          <Suspense fallback={<Loading />}>{body}</Suspense>
        </main>
        {!wide && <Footer go={go} demo={demo} setDemo={setDemo} isAdmin={!!user?.isAdmin} openCookies={() => setCookiePrefs(true)} socials={settings.socials} />}
      </div>
      <AuthModal
        open={auth.open}
        mode={auth.mode}
        setMode={(m) => setAuth({ ...auth, mode: m })}
        onClose={() => setAuth({ ...auth, open: false })}
        onAuthed={onAuthed}
        user={user}
        onUpdate={async (patch) => { await saveMe(patch); setAuth({ ...auth, open: false }); notify('Bölümün kaydedildi'); go('derslerim'); }}
      />
      <CookieBanner prefsOpen={cookiePrefs} setPrefsOpen={setCookiePrefs} />
      {toast && <div className="app-toast" role="status"><span className="toast-dot" />{toast}</div>}
    </div>
  );
}
