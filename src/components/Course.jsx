import { DEPARTMENTS } from '../content/catalog.js';
import { LAB_ICON, AccessTag, canOpen, doneCount } from './common.jsx';

export default function Course({ course, progress, user, premium, demo, go, openAuth }) {
  const dept = DEPARTMENTS.find((d) => d.id === course.dept);
  const open = (i) => {
    if (canOpen(i, { user, premium, demo })) go(`konu-${course.id}-${i + 1}`);
    else if (i === 1) openAuth('Bu konu kayıt olanlara ücretsiz.');
    else go('fiyat');
  };
  return (
    <section className="band">
      <p className="crumbs"><a href="#">Ana sayfa</a> › <a href={'#bolum-' + dept.id}>{dept.title}</a> › {course.title}</p>
      <div className={'course-head lab-' + course.lab}>
        <span className="cc-icon big">{LAB_ICON[course.lab]}</span>
        <div>
          <h1>{course.title}</h1>
          <p className="lead">{course.desc}</p>
          <p className="muted">Uygulama ortamı: <strong>{course.labName}</strong></p>
        </div>
      </div>
      <ol className="lesson-list">
        {course.lessons.map((l, i) => {
          const done = doneCount(progress, course, l);
          const ok = canOpen(i, { user, premium, demo });
          return (
            <li key={l.id}>
              <button className={'lesson-row' + (ok ? '' : ' locked')} onClick={() => open(i)}>
                <span className={'num' + (done === l.tasks.length ? ' full' : '')}>{done === l.tasks.length ? '✓' : i + 1}</span>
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
    </section>
  );
}
