import { COURSES } from '../content/catalog.js';
import { Icon } from './common.jsx';
import { CourseItem } from './Catalog.jsx';

export default function Department({ dept, progress, user }) {
  return (
    <div className="page">
      <p className="crumbs"><a href="#dersler">Dersler</a> <span>/</span> {dept.title}</p>
      <header className="dept-hero" style={{ '--dc': dept.color }}>
        <span className="dh-icon"><Icon name={dept.icon} size={30} /></span>
        <div>
          <span className="tag">{dept.field}{dept.status === 'beta' ? ' · Deneme' : ''}</span>
          <h1>{dept.title}</h1>
          <p className="lead">Uygulama ortamı: {dept.lab}.</p>
        </div>
      </header>
      <div className="course-list">
        {(dept.courses || []).map((cid) => <CourseItem key={cid} c={COURSES[cid]} progress={progress} user={user} />)}
      </div>
      {dept.status === 'beta' && <p className="note">Bu bölüm deneme aşamasında. Hangi derslerin ekleneceğini öğrenci geri bildirimine göre belirliyoruz.</p>}
    </div>
  );
}
