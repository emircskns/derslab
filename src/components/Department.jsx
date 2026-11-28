import { COURSES } from '../content/catalog.js';
import { LAB_ICON, doneCount } from './common.jsx';

export default function Department({ dept, progress }) {
  return (
    <section className="band">
      <p className="crumbs"><a href="#">Ana sayfa</a> › {dept.title}</p>
      <h1>{dept.title} {dept.badge && <span className="tag">{dept.badge}</span>}</h1>
      <p className="lead">Her ders kendi uygulama ortamıyla gelir. Konuyu oku, yanında hemen uygula.</p>
      <div className="course-grid">
        {dept.courses.map((cid) => {
          const c = COURSES[cid];
          const total = c.lessons.reduce((s, l) => s + l.tasks.length, 0);
          const done = c.lessons.reduce((s, l) => s + doneCount(progress, c, l), 0);
          return (
            <a key={cid} href={'#ders-' + cid} className={'course-card lab-' + c.lab}>
              <span className="cc-icon">{LAB_ICON[c.lab]}</span>
              <h3>{c.title}</h3>
              <p>{c.desc}</p>
              <div className="cc-meta"><span>{c.lessons.length} konu · {total} görev</span><span>{c.labName}</span></div>
              <div className="bar"><i style={{ width: `${(done / total) * 100}%` }} /></div>
            </a>
          );
        })}
      </div>
      {dept.badge && <p className="muted note">Bu bölüm deneme aşamasında. Hangi derslerin ekleneceğini öğrenci geri bildirimine göre belirleyeceğiz.</p>}
    </section>
  );
}
