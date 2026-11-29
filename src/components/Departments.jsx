import { useState } from 'react';
import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import { Icon, IconTile, Modal } from './common.jsx';

const STATUS = { active: ['Açık', 'ok'], beta: ['Deneme', 'warn'], soon: ['Yakında', ''] };

export default function Departments({ user, myDept, go, requireAuth, openDept }) {
  const [sel, setSel] = useState(null);
  const d = DEPARTMENTS.find((x) => x.id === sel);
  const n = d?.courses ? d.courses.length : 0;
  const lessons = d?.courses ? d.courses.reduce((s, c) => s + COURSES[c].lessons.length, 0) : 0;

  return (
    <div className="page">
      <header className="page-head" data-reveal>
        <h1>Bölümler</h1>
        <p className="lead">Bölümünü seç; derslerin ve uygulama ortamların ona göre hazırlanır.</p>
      </header>
      <div className="dept-grid">
        {DEPARTMENTS.map((x, i) => {
          const [label, cls] = STATUS[x.status];
          return (
            <button key={x.id} className={'card dept-card' + (x.status === 'soon' ? ' soon' : '') + (myDept?.id === x.id ? ' mine' : '')} onClick={() => setSel(x.id)} data-reveal style={{ '--d': (i % 4) * 60 + 'ms' }}>
              <div className="dc-top">
                <IconTile icon={x.icon} color={x.color} size={52} />
                <span className={'tag ' + cls}>{myDept?.id === x.id ? 'Bölümün' : label}</span>
              </div>
              <h3>{x.title}</h3>
              <p>{x.short || x.lab}</p>
              <span className="dc-more">Detaylar <Icon name="arrow" size={15} /></span>
            </button>
          );
        })}
      </div>

      <Modal open={!!d} onClose={() => setSel(null)} label={d?.title}>
        {d && (
          <div className="dept-modal">
            <IconTile icon={d.icon} color={d.color} size={60} />
            <h2>{d.title}</h2>
            <span className={'tag ' + STATUS[d.status][1]}>{STATUS[d.status][0]}</span>
            <ul className="dm-list">
              <li><Icon name="terminal" size={18} /><span><strong>Uygulama ortamı</strong>{d.lab}</span></li>
              {d.status !== 'soon'
                ? <li><Icon name="book" size={18} /><span><strong>İçerik</strong>{n} ders, {lessons} konu</span></li>
                : <li><Icon name="clock" size={18} /><span><strong>Durum</strong>Ders notları hazırlanıyor. Açıldığında haber vereceğiz.</span></li>}
              <li><Icon name="gift" size={18} /><span><strong>Ücretsiz deneme</strong>Kayıt olunca her derste ilk konu ücretsiz.</span></li>
            </ul>
            <div className="dm-actions">
              {!user && d.status !== 'soon' && <button className="btn primary full" onClick={() => { setSel(null); requireAuth('derslerim'); }}>Bu bölümle kayıt ol</button>}
              {user && myDept?.id === d.id && <button className="btn primary full" onClick={() => { setSel(null); go('derslerim'); }}>Derslerime git</button>}
              {user && myDept?.id !== d.id && d.status !== 'soon' && <button className="btn primary full" onClick={() => { setSel(null); openDept(); }}>Bölümümü değiştir</button>}
              {d.status === 'soon' && <button className="btn soft full" onClick={() => setSel(null)}>Tamam</button>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
