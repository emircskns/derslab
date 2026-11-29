import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import { Icon, IconTile, LAB_ICON, courseStats, lessonKey, canOpen } from './common.jsx';

export function CourseCard({ c, progress, user, i = 0 }) {
  const d = DEPARTMENTS.find((x) => x.id === c.dept);
  const s = courseStats(progress, c);
  return (
    <a href={'/ders/' + c.id} className="card course-card" data-reveal style={{ '--d': i * 60 + 'ms' }}>
      <div className="cc-top">
        <IconTile icon={LAB_ICON[c.lab]} color={d.color} size={48} />
        {user && <span className="cc-pct">%{s.pct}</span>}
      </div>
      <h3>{c.title}</h3>
      <p>{c.desc}</p>
      <div className="cc-meta"><span><Icon name="book" size={15} /> {c.lessons.length} konu</span><span><Icon name="check" size={15} /> {s.total} görev</span></div>
      {user && <span className="bar"><i style={{ width: s.pct + '%', background: d.color }} /></span>}
    </a>
  );
}

// Kaldığı yer: ilk eksik görevi olan, açabildiği konu
function nextLesson(courses, progress, ctx) {
  for (const c of courses) {
    for (let i = 0; i < c.lessons.length; i++) {
      const l = c.lessons[i];
      if (l.hidden) continue;
      const done = (progress[lessonKey(c, l)] || []).length;
      if (done < l.tasks.length && canOpen(i, ctx)) return { c, l, i, done };
    }
  }
  return null;
}

export default function Dashboard({ user, premium, demo, progress, streak, myDept, go, requireAuth, openDept }) {
  if (!user) {
    return (
      <div className="page">
        <div className="card empty-state" data-reveal>
          <IconTile icon="lock" color="#3B6CF6" size={60} />
          <h2>Derslerin seni bekliyor</h2>
          <p>Derslerini görmek için giriş yap ya da ücretsiz kayıt ol.</p>
          <div className="cta center"><button className="btn primary" onClick={() => requireAuth('derslerim')}>Ücretsiz kayıt ol</button><button className="btn soft" onClick={() => requireAuth('derslerim', 'giris')}>Giriş yap</button></div>
        </div>
      </div>
    );
  }
  const courses = (myDept?.courses || []).map((id) => COURSES[id]);
  const nx = nextLesson(courses, progress, { user, premium, demo });
  const tasks = courses.reduce((s, c) => s + courseStats(progress, c).done, 0);
  const total = courses.reduce((s, c) => s + courseStats(progress, c).total, 0);

  return (
    <div className="page">
      <header className="dash-head" data-reveal>
        <div>
          <p className="muted">Merhaba {user.name.split(' ')[0]},</p>
          <h1>Bugün ne çalışıyoruz?</h1>
        </div>
        {myDept && <button className="dept-pill" onClick={openDept}><IconTile icon={myDept.icon} color={myDept.color} size={30} />{myDept.title}<Icon name="down" size={15} /></button>}
      </header>

      <div className="stat-row" data-reveal>
        <div className="card stat"><IconTile icon="flame" color="#F59E0B" size={44} /><div><b>{streak}</b><span>günlük seri</span></div></div>
        <div className="card stat"><IconTile icon="check" color="#16A34A" size={44} /><div><b>{tasks}<small>/{total}</small></b><span>tamamlanan görev</span></div></div>
        <div className="card stat"><IconTile icon={premium ? 'star' : 'gift'} color="#8B5CF6" size={44} /><div><b className="sm-b">{premium ? 'Premium' : 'Ücretsiz'}</b><span>{premium ? 'tüm konular açık' : 'her derste ilk konu'}</span></div></div>
      </div>

      {nx && (
        <a className="card continue" href={`/ders/${nx.c.id}/${nx.i + 1}`} data-reveal>
          <IconTile icon="play" color="#3B6CF6" size={52} />
          <div className="ct-main">
            <small>{nx.done ? 'Kaldığın yerden devam et' : 'Sıradaki konu'}</small>
            <strong>{nx.l.title}</strong>
            <span>{nx.c.title} · {nx.done}/{nx.l.tasks.length} görev</span>
          </div>
          <span className="btn primary">Devam et <Icon name="arrow" size={16} /></span>
        </a>
      )}

      <section className="sec-sm">
        <h2 data-reveal>Derslerim</h2>
        {!myDept && <div className="card empty-state"><p>Henüz bölüm seçmedin.</p><button className="btn primary" onClick={openDept}>Bölümünü seç</button></div>}
        {myDept && myDept.status === 'soon' && <div className="card empty-state"><IconTile icon="clock" color={myDept.color} size={52} /><h3>{myDept.title} hazırlanıyor</h3><p>Ders notları hazırlanınca burada görünecek.</p></div>}
        <div className="course-grid">
          {courses.map((c, i) => <CourseCard key={c.id} c={c} progress={progress} user={user} i={i} />)}
        </div>
      </section>

      {!premium && (
        <div className="card promo" data-reveal>
          <IconTile icon="rocket" color="#3B6CF6" size={52} />
          <div><h3>Tüm konuları aç</h3><p>Premium ile bölümündeki tüm konular ve görevler açılır.</p></div>
          <button className="btn primary" onClick={() => go('paketler')}>Paketleri gör</button>
        </div>
      )}
    </div>
  );
}
