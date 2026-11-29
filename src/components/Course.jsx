import { DEPARTMENTS } from '../content/catalog.js';
import { Icon, LAB_ICON, AccessTag, canOpen, doneCount, courseStats } from './common.jsx';

export default function Course({ course, progress, user, premium, demo, go, requireAuth }) {
  const dept = DEPARTMENTS.find((d) => d.id === course.dept);
  const s = courseStats(progress, course);
  const open = (i) => {
    const target = `konu-${course.id}-${i + 1}`;
    if (!user) return requireAuth(target);
    if (canOpen(i, { user, premium, demo })) go(target);
    else go('paketler');
  };
  return (
    <div className="page">
      <p className="crumbs"><a href="#dersler">Dersler</a> <span>/</span> <a href={'#bolum-' + dept.id}>{dept.title}</a> <span>/</span> {course.title}</p>
      <header className="course-hero" style={{ '--dc': dept.color }}>
        <span className="dh-icon"><Icon name={LAB_ICON[course.lab]} size={30} /></span>
        <div className="ch-main">
          <h1>{course.title}</h1>
          <p className="lead">{course.desc}</p>
          <div className="ch-meta">
            <span><Icon name="book" size={16} /> {course.lessons.length} konu</span>
            <span><Icon name="check" size={16} /> {s.total} görev</span>
            <span><Icon name={LAB_ICON[course.lab]} size={16} /> {course.labName}</span>
          </div>
        </div>
        {user && (
          <div className="ch-prog">
            <span className="ring big" style={{ '--p': s.pct }}><b>%{s.pct}</b></span>
            <small>{s.done}/{s.total} görev</small>
          </div>
        )}
      </header>
      {!user && (
        <div className="notice">
          <Icon name="lock" size={18} />
          <span>Dersleri açmak için ücretsiz hesap gerekli. Kayıt olunca her derste ilk konu ücretsiz.</span>
          <button className="btn dark sm" onClick={() => requireAuth('ders-' + course.id)}>Kayıt ol</button>
        </div>
      )}
      <ol className="lesson-list">
        {course.lessons.map((l, i) => {
          const done = doneCount(progress, course, l);
          const ok = canOpen(i, { user, premium, demo });
          const full = done === l.tasks.length;
          return (
            <li key={l.id}>
              <button className={'lesson-row' + (ok ? '' : ' locked')} onClick={() => open(i)}>
                <span className={'num' + (full ? ' full' : '')}>{full ? <Icon name="check" size={16} /> : i + 1}</span>
                <span className="lr-main">
                  <strong>{l.title}</strong>
                  <small>{l.minutes} dk · {done}/{l.tasks.length} görev</small>
                </span>
                <AccessTag index={i} user={user} premium={premium} demo={demo} />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
