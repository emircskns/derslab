import { useEffect, useState, useCallback } from 'react';
import { BRAND } from './config.js';
import { store } from './store.js';
import { COURSES, DEPARTMENTS } from './content/catalog.js';
import Home from './components/Home.jsx';
import Department from './components/Department.jsx';
import Course from './components/Course.jsx';
import LessonPage from './components/LessonPage.jsx';
import Pricing from './components/Pricing.jsx';
import AuthModal from './components/AuthModal.jsx';

// Rotalar düz hash adlarıdır: #bolum-bp, #ders-os, #konu-os-2, #fiyat
function parse(hash) {
  const h = hash.replace(/^#/, '');
  let m;
  if ((m = h.match(/^bolum-(\w+)$/))) return { page: 'dept', id: m[1] };
  if ((m = h.match(/^ders-(\w+)$/))) return { page: 'course', id: m[1] };
  if ((m = h.match(/^konu-(\w+)-(\d+)$/))) return { page: 'lesson', id: m[1], index: +m[2] - 1 };
  if (h === 'fiyat') return { page: 'pricing' };
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState(() => parse(location.hash));
  const [user, setUserS] = useState(() => store.get('user', null));
  const [premium, setPremiumS] = useState(() => store.get('premium', false));
  const [demo, setDemoS] = useState(() => store.get('demo', false));
  const [progress, setProgressS] = useState(() => store.get('progress', {}));
  const [auth, setAuth] = useState(null); // {reason}

  const setUser = (u) => { setUserS(u); store.set('user', u); };
  const setPremium = (v) => { setPremiumS(v); store.set('premium', v); };
  const setDemo = (v) => { setDemoS(v); store.set('demo', v); };
  const setProgress = useCallback((fn) => setProgressS((p) => { const n = typeof fn === 'function' ? fn(p) : fn; store.set('progress', n); return n; }), []);

  useEffect(() => {
    const on = () => { setRoute(parse(location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const go = (name) => { if (location.hash.replace('#', '') === name) window.scrollTo(0, 0); else location.hash = name; };
  const ctx = { user, premium, demo, progress, setProgress, go, openAuth: (reason) => setAuth({ reason: reason || '' }) };

  let body;
  if (route.page === 'dept' && DEPARTMENTS.find((d) => d.id === route.id)) body = <Department dept={DEPARTMENTS.find((d) => d.id === route.id)} {...ctx} />;
  else if (route.page === 'course' && COURSES[route.id]) body = <Course course={COURSES[route.id]} {...ctx} />;
  else if (route.page === 'lesson' && COURSES[route.id]?.lessons[route.index]) body = <LessonPage key={route.id + route.index} course={COURSES[route.id]} index={route.index} {...ctx} />;
  else if (route.page === 'pricing') body = <Pricing {...ctx} setPremium={setPremium} />;
  else body = <Home {...ctx} />;

  return (
    <div className="app">
      <header className="top">
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); go(''); }}>
          <span className="logo" aria-hidden>
            <svg viewBox="0 0 32 32" width="28" height="28"><rect x="2" y="2" width="28" height="28" rx="8" fill="var(--ink)" /><path d="M9 12l5 4-5 4" stroke="var(--hl)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M16 21h7" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round" /></svg>
          </span>
          {BRAND.name}
        </a>
        <nav className="nav">
          {DEPARTMENTS.map((d) => <a key={d.id} href={'#bolum-' + d.id} className={route.page === 'dept' && route.id === d.id ? 'cur' : ''}>{d.short}</a>)}
          <a href="#fiyat" className={route.page === 'pricing' ? 'cur' : ''}>Fiyat</a>
        </nav>
        <div className="acct">
          {premium && <span className="pill hl">Premium</span>}
          {user ? (
            <button className="ghost" onClick={() => setUser(null)} title="Çıkış yap">{user.name.split(' ')[0]} · Çıkış</button>
          ) : (
            <button className="btn primary sm" onClick={() => setAuth({ reason: '' })}>Ücretsiz kayıt</button>
          )}
        </div>
      </header>
      <main>{body}</main>
      <footer className="foot">
        <div>
          <strong>{BRAND.name}</strong> · {BRAND.school} öğrencileri tarafından, öğrenciler için.
          <div className="muted sm">Bu bir önizleme sürümüdür. Kayıt ve ödeme şimdilik sadece bu tarayıcıda çalışır.</div>
        </div>
        <div className="foot-tools">
          <label className="switch"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Ekip önizlemesi: tüm konuları aç</label>
          <button className="ghost sm" onClick={() => { setProgress({}); setPremium(false); setUser(null); }}>Demo verisini sıfırla</button>
        </div>
      </footer>
      {auth && (
        <AuthModal
          reason={auth.reason}
          onClose={() => setAuth(null)}
          onDone={(u) => { setUser(u); setAuth(null); }}
        />
      )}
    </div>
  );
}
