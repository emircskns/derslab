import { COURSES } from '../content/catalog.js';
import { Icon, IconTile } from './common.jsx';
import { CourseCard } from './Dashboard.jsx';

export default function Department({ dept, progress, user, requireAuth }) {
  return (
    <div className="page">
      <p className="crumbs"><a href="/bolumler">Bölümler</a> <Icon name="right" size={14} /> {dept.title}</p>
      <header className="hero-card" style={{ '--dc': dept.color }} data-reveal>
        <IconTile icon={dept.icon} color={dept.color} size={64} />
        <div>
          <h1>{dept.title}</h1>
          <p className="lead">{dept.lab}</p>
        </div>
      </header>
      {user ? (
        <div className="course-grid">
          {(dept.courses || []).map((cid, i) => <CourseCard key={cid} c={COURSES[cid]} progress={progress} user={user} i={i} />)}
        </div>
      ) : (
        <div className="card empty-state" data-reveal>
          <IconTile icon="lock" color={dept.color} size={56} />
          <h2>Dersleri görmek için kayıt ol</h2>
          <p>Kayıt ücretsiz. Bölümünü seçtikten sonra derslerin burada açılır.</p>
          <button className="btn primary" onClick={() => requireAuth('bolum-' + dept.id)}>Ücretsiz kayıt ol</button>
        </div>
      )}
    </div>
  );
}
