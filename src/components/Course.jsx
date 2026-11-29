import { DEPARTMENTS } from '../content/catalog.js';
import { Icon, IconTile, LAB_ICON, AccessTag, canOpen, doneCount, courseStats } from './common.jsx';

export default function Course({ course, progress, user, premium, demo, go, requireAuth }) {
  const dept = DEPARTMENTS.find((d) => d.id === course.dept);
  const s = courseStats(progress, course);

  if (!user) {
    return (
      <div className="page">
        <div className="card empty-state" data-reveal>
          <IconTile icon="lock" color={dept.color} size={60} />
          <h2>Bu ders kayıtlı öğrencilere açık</h2>
          <p>Ücretsiz kayıt ol, bölümünü seç ve ilk konuyu hemen dene.</p>
          <div className="cta center"><button className="btn primary" onClick={() => requireAuth('ders-' + course.id)}>Ücretsiz kayıt ol</button><button className="btn soft" onClick={() => requireAuth('ders-' + course.id, 'giris')}>Giriş yap</button></div>
        </div>
      </div>
    );
  }

  const open = (i) => (canOpen(i, { user, premium, demo }) ? go(`konu-${course.id}-${i + 1}`) : go('paketler'));
  return (
    <div className="page">
      <p className="crumbs"><a href="/derslerim">Derslerim</a> <Icon name="right" size={14} /> {course.title}</p>
      <header className="hero-card" style={{ '--dc': dept.color }} data-reveal>
        <IconTile icon={LAB_ICON[course.lab]} color={dept.color} size={64} />
        <div className="hc-main">
          <h1>{course.title}</h1>
          <p className="lead">{course.desc}</p>
          <div className="hc-meta">
            <span><Icon name="book" size={16} /> {course.lessons.length} konu</span>
            <span><Icon name="check" size={16} /> {s.total} görev</span>
            <span><Icon name={LAB_ICON[course.lab]} size={16} /> {course.labName}</span>
          </div>
        </div>
        <div className="ring" style={{ '--p': s.pct, '--rc': dept.color }}><b>%{s.pct}</b></div>
      </header>
      <ol className="lesson-list">
        {course.lessons.map((l, i) => {
          if (l.hidden) return null;
          const done = doneCount(progress, course, l);
          const ok = canOpen(i, { user, premium, demo });
          const full = done === l.tasks.length;
          return (
            <li key={l.id} data-reveal style={{ '--d': i * 50 + 'ms' }}>
              <button className={'card lesson-row' + (ok ? '' : ' locked')} onClick={() => open(i)}>
                <span className={'num' + (full ? ' full' : '')}>{full ? <Icon name="check" size={16} stroke={3} /> : ok ? i + 1 : <Icon name="lock" size={15} />}</span>
                <span className="lr-main">
                  <strong>{l.title}</strong>
                  <small><Icon name="clock" size={13} /> {l.minutes} dk · {done}/{l.tasks.length} görev</small>
                </span>
                <AccessTag index={i} user={user} premium={premium} demo={demo} />
                <Icon name="right" size={18} className="lr-arrow" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
