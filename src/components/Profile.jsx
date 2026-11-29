import { useState } from 'react';
import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import { dayKey } from '../auth.js';
import { Icon, Avatar, LAB_ICON, courseStats, lessonKey } from './common.jsx';

const BADGES = [
  { id: 'first', title: 'İlk adım', desc: 'İlk görevini tamamla', test: (s) => s.tasks >= 1, color: '#C8F03C', icon: 'check' },
  { id: 'lesson', title: 'Konu bitti', desc: 'Bir konunun tüm görevlerini bitir', test: (s) => s.lessons >= 1, color: '#7CC4FF', icon: 'book' },
  { id: 'streak3', title: '3 günlük seri', desc: '3 gün üst üste çalış', test: (s) => s.best >= 3, color: '#FFB547', icon: 'flame' },
  { id: 'tasks25', title: '25 görev', desc: 'Toplam 25 görev tamamla', test: (s) => s.tasks >= 25, color: '#FF8A65', icon: 'spark' },
  { id: 'multi', title: 'Çok yönlü', desc: '3 farklı derste görev yap', test: (s) => s.courses >= 3, color: '#B8A8FF', icon: 'users' },
  { id: 'streak7', title: 'Haftalık seri', desc: '7 gün üst üste çalış', test: (s) => s.best >= 7, color: '#8EE3C0', icon: 'flame' },
];

function Calendar({ days }) {
  const set = new Set(days);
  const cells = [];
  const d = new Date();
  d.setDate(d.getDate() - 27);
  for (let i = 0; i < 28; i++) {
    const k = dayKey(d);
    cells.push(<span key={k} className={'cal-d' + (set.has(k) ? ' on' : '') + (i === 27 ? ' today' : '')} title={d.toLocaleDateString('tr-TR')} />);
    d.setDate(d.getDate() + 1);
  }
  return <div className="cal" aria-label="Son 4 haftalık çalışma takvimi">{cells}</div>;
}

export default function Profile({ user, premium, progress, streak, activity, setUser, go, demo, setDemo }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: user.name, bolum: user.bolum, sinif: user.sinif });
  const [copied, setCopied] = useState(false);

  const courses = Object.values(COURSES);
  const tasks = Object.values(progress).reduce((s, a) => s + a.length, 0);
  const lessons = courses.reduce((s, c) => s + c.lessons.filter((l) => (progress[lessonKey(c, l)] || []).length === l.tasks.length).length, 0);
  const touched = courses.filter((c) => courseStats(progress, c).done > 0);
  const stats = { tasks, lessons, best: Math.max(activity.best || 0, streak), courses: touched.length };

  const save = (e) => { e.preventDefault(); setUser({ ...user, ...f, name: f.name.trim() || user.name }); setEdit(false); };
  const until = user.plan ? new Date(user.plan.until).toLocaleDateString('tr-TR') : null;

  return (
    <div className="page profile">
      <header className="prof-head">
        <Avatar user={user} size={84} />
        <div className="ph-main">
          <h1>{user.name}</h1>
          <p className="muted">@{user.handle} · {user.bolum || 'Bölüm seçilmedi'}{user.sinif ? ` · ${user.sinif}. sınıf` : ''}</p>
          <div className="ph-tags">
            <span className={'tag ' + (premium ? 'lime' : '')}>{premium ? `${user.plan.name} · ${until} tarihine kadar` : 'Ücretsiz hesap'}</span>
            <span className="tag">Katılım: {new Date(user.createdAt).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
        <div className="ph-acts">
          <button className="btn ghost-b" onClick={() => setEdit(!edit)}>Profili düzenle</button>
          <button className="btn ghost-b" onClick={() => { setUser(null); go(''); }}><Icon name="logout" size={16} /> Çıkış</button>
        </div>
      </header>

      {edit && (
        <form className="edit-card" onSubmit={save}>
          <label>Ad soyad<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label>Bölüm
            <select value={f.bolum} onChange={(e) => setF({ ...f, bolum: e.target.value })}>
              {DEPARTMENTS.map((d) => <option key={d.id} value={d.title}>{d.title}</option>)}
              <option value="Diğer">Diğer</option>
            </select>
          </label>
          <label>Sınıf
            <select value={f.sinif} onChange={(e) => setF({ ...f, sinif: e.target.value })}>
              {['1', '2', '3', '4'].map((s) => <option key={s} value={s}>{s}. sınıf</option>)}
            </select>
          </label>
          <button className="btn dark" type="submit">Kaydet</button>
        </form>
      )}

      <section className="stat-row">
        <div className="stat" style={{ '--sc': '#FFB547' }}><Icon name="flame" size={22} /><b>{streak}</b><span>günlük seri</span></div>
        <div className="stat" style={{ '--sc': '#C8F03C' }}><Icon name="check" size={22} /><b>{tasks}</b><span>görev</span></div>
        <div className="stat" style={{ '--sc': '#7CC4FF' }}><Icon name="book" size={22} /><b>{lessons}</b><span>biten konu</span></div>
        <div className="stat" style={{ '--sc': '#FF8A65' }}><Icon name="spark" size={22} /><b>{stats.best}</b><span>en uzun seri</span></div>
      </section>

      <div className="prof-grid">
        <section className="panel">
          <h2>Derslerim</h2>
          {touched.length === 0 && <p className="empty">Henüz bir derse başlamadın. <a href="#dersler">Derslere göz at</a></p>}
          {courses.map((c) => {
            const s = courseStats(progress, c);
            const d = DEPARTMENTS.find((x) => x.id === c.dept);
            return (
              <a key={c.id} href={'#ders-' + c.id} className="my-course">
                <span className="ci-icon sm" style={{ background: d.color }}><Icon name={LAB_ICON[c.lab]} size={18} /></span>
                <span className="mc-main"><strong>{c.title}</strong><span className="bar"><i style={{ width: s.pct + '%' }} /></span></span>
                <span className="mc-pct">%{s.pct}</span>
              </a>
            );
          })}
        </section>

        <section className="panel">
          <h2>Çalışma takvimi</h2>
          <p className="muted sm">Son 4 hafta. Görev tamamladığın günler işaretlenir.</p>
          <Calendar days={activity.days} />
          <h2 className="mt">Rozetler</h2>
          <div className="badges">
            {BADGES.map((b) => {
              const got = b.test(stats);
              return (
                <div key={b.id} className={'badge' + (got ? ' got' : '')} title={b.desc}>
                  <span style={{ background: got ? b.color : undefined }}><Icon name={b.icon} size={18} /></span>
                  <strong>{b.title}</strong><small>{b.desc}</small>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="prof-grid">
        <section className="panel">
          <h2>Üyelik</h2>
          {premium ? (
            <p>{user.plan.name} paketin <strong>{until}</strong> tarihine kadar aktif. Tüm konular açık.</p>
          ) : (
            <>
              <p>Ücretsiz hesapla her derste ilk konu açık. Tüm konular için bir paket seç.</p>
              <button className="btn dark" onClick={() => go('paketler')}>Paketleri gör</button>
            </>
          )}
        </section>
        <section className="panel invite-panel">
          <h2>Arkadaşını davet et</h2>
          <p>Arkadaşın senin kodunla kayıt olursa ikiniz de <strong>1 hafta Premium</strong> kazanırsınız.</p>
          <div className="row">
            <code className="big-code">{user.code}</code>
            <button className="btn ghost-b" onClick={() => navigator.clipboard?.writeText(user.code).then(() => setCopied(true), () => {})}>{copied ? 'Kopyalandı' : 'Kopyala'}</button>
          </div>
        </section>
      </div>

      <details className="dev">
        <summary>Ekip araçları</summary>
        <label className="switch"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Tüm konuları aç (önizleme)</label>
      </details>
    </div>
  );
}
