import { useState } from 'react';
import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import { Icon, LAB_ICON, courseStats } from './common.jsx';
import { DeptRow } from './Home.jsx';

export function CourseItem({ c, progress, user }) {
  const d = DEPARTMENTS.find((x) => x.id === c.dept);
  const s = courseStats(progress, c);
  return (
    <a href={'#ders-' + c.id} className="course-item">
      <span className="ci-icon" style={{ background: d.color }}><Icon name={LAB_ICON[c.lab]} size={22} /></span>
      <span className="ci-main">
        <small className="ci-dept">{d.title}</small>
        <strong>{c.title}</strong>
        <span className="ci-desc">{c.desc}</span>
        <span className="ci-meta">{c.lessons.length} konu · {s.total} görev · {c.labName}</span>
      </span>
      {user && s.done > 0 ? (
        <span className="ci-prog" aria-label={`%${s.pct} tamamlandı`}><span className="ring" style={{ '--p': s.pct }}><b>%{s.pct}</b></span></span>
      ) : <Icon name="arrow" size={18} className="dr-arrow" />}
    </a>
  );
}

export default function Catalog({ progress, user }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const list = Object.values(COURSES).filter((c) => (f === 'all' || c.dept === f) && (c.title + c.desc).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')));
  const active = DEPARTMENTS.filter((d) => d.status !== 'soon');
  return (
    <div className="page">
      <header className="page-head">
        <h1>Dersler</h1>
        <p className="lead">Açık bölümlerdeki tüm dersler. Her dersin kendi uygulama ortamı var.</p>
      </header>
      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ders ara: SQL, devre, terminal…" aria-label="Ders ara" />
        </label>
        <div className="seg" role="tablist" aria-label="Bölüm filtresi">
          <button className={f === 'all' ? 'on' : ''} onClick={() => setF('all')}>Tümü</button>
          {active.map((d) => <button key={d.id} className={f === d.id ? 'on' : ''} onClick={() => setF(d.id)}><i style={{ background: d.color }} />{d.title}</button>)}
        </div>
      </div>
      <div className="course-list">
        {list.map((c) => <CourseItem key={c.id} c={c} progress={progress} user={user} />)}
        {!list.length && <p className="empty">Aramana uygun ders bulunamadı.</p>}
      </div>

      <section className="sec">
        <div className="sec-head"><div><h2>Bölümler</h2><p className="lead">Yakında açılacak bölümler için ders notları hazırlanıyor. Bölümün listede yoksa Topluluk'tan bize yaz.</p></div></div>
        <div className="dept-list">{DEPARTMENTS.map((d) => <DeptRow key={d.id} d={d} />)}</div>
      </section>
    </div>
  );
}
