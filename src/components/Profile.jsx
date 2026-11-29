import { useState } from 'react';
import { deleteMyAccount, niceError } from '../api.js';
import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import { dayKey } from '../auth.js';
import { Icon, IconTile, Avatar, LAB_ICON, courseStats, lessonKey } from './common.jsx';

const BADGES = [
  { id: 'first', title: 'İlk adım', desc: 'İlk görevini tamamla', test: (s) => s.tasks >= 1, color: '#3B6CF6', icon: 'check' },
  { id: 'lesson', title: 'Konu bitti', desc: 'Bir konunun tüm görevlerini bitir', test: (s) => s.lessons >= 1, color: '#14B8A6', icon: 'book' },
  { id: 'streak3', title: '3 günlük seri', desc: '3 gün üst üste çalış', test: (s) => s.best >= 3, color: '#F59E0B', icon: 'flame' },
  { id: 'tasks25', title: '25 görev', desc: 'Toplam 25 görev tamamla', test: (s) => s.tasks >= 25, color: '#F43F5E', icon: 'spark' },
  { id: 'multi', title: 'Çok yönlü', desc: '3 farklı derste görev yap', test: (s) => s.courses >= 3, color: '#8B5CF6', icon: 'users' },
  { id: 'streak7', title: 'Haftalık seri', desc: '7 gün üst üste çalış', test: (s) => s.best >= 7, color: '#06B6D4', icon: 'flame' },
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

export default function Profile({ user, booting, premium, progress, streak, activity, saveMe, go, demo, setDemo, logout, openDept, requireAuth, notify }) {
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState({ open: false, text: '', err: '' });
  const [f, setF] = useState({ name: user?.name || '', sinif: user?.sinif || '1' });
  const [copied, setCopied] = useState(false);
  if (!user && booting) return <div className="page loading"><span className="spinner" /> Yükleniyor…</div>;
  if (!user) {
    return (
      <div className="page"><div className="card empty-state"><h2>Profilini görmek için giriş yap</h2><div className="cta center"><button className="btn primary" onClick={() => requireAuth('profil', 'giris')}>Giriş yap</button></div></div></div>
    );
  }

  const courses = Object.values(COURSES);
  const tasks = Object.values(progress).reduce((s, a) => s + a.length, 0);
  const lessons = courses.reduce((s, c) => s + c.lessons.filter((l) => (progress[lessonKey(c, l)] || []).length === l.tasks.length).length, 0);
  const touched = courses.filter((c) => courseStats(progress, c).done > 0);
  const stats = { tasks, lessons, best: Math.max(activity.best || 0, streak), courses: touched.length };

  const save = async (e) => {
    e.preventDefault();
    const name = f.name.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 60) return notify?.('Ad soyad 2-60 karakter olmalı.');
    setBusy(true);
    try { await saveMe({ name, sinif: f.sinif }); setEdit(false); notify?.('Profil güncellendi'); }
    catch (x) { notify?.(niceError(x)); }
    finally { setBusy(false); }
  };
  const removeAccount = async (e) => {
    e.preventDefault();
    if (del.text.trim().toUpperCase() !== 'SIL') return setDel({ ...del, err: 'Onaylamak için SIL yaz.' });
    setBusy(true);
    try { await deleteMyAccount(); location.href = '/'; }
    catch (x) { setDel({ ...del, err: niceError(x) }); setBusy(false); }
  };
  const until = user.plan ? new Date(user.plan.until).toLocaleDateString('tr-TR') : null;

  return (
    <div className="page profile">
      <header className="prof-head">
        <Avatar user={user} size={84} />
        <div className="ph-main">
          <h1>{user.name}</h1>
          <p className="muted">@{user.handle} · {user.bolum || 'Bölüm seçilmedi'}{user.sinif ? ` · ${user.sinif}. sınıf` : ''}</p>
          <div className="ph-tags">
            <span className={'tag ' + (premium ? 'accent' : '')}>{premium ? `${user.plan.name} · ${until} tarihine kadar` : 'Ücretsiz hesap'}</span>
            <span className="tag">Katılım: {new Date(user.createdAt).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</span>
          </div>
        </div>
        <div className="ph-acts">
          <button className="btn soft" onClick={() => setEdit(!edit)}>Profili düzenle</button>
          <button className="btn soft" onClick={openDept}><Icon name="grid" size={16} /> Bölümü değiştir</button>
          <button className="btn soft" onClick={logout}><Icon name="logout" size={16} /> Çıkış</button>
        </div>
      </header>

      {edit && (
        <form className="edit-card" onSubmit={save}>
          <label>Ad soyad<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <label>Sınıf
            <select value={f.sinif} onChange={(e) => setF({ ...f, sinif: e.target.value })}>
              {['1', '2', '3', '4'].map((s) => <option key={s} value={s}>{s}. sınıf</option>)}
            </select>
          </label>
          <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Bekle…' : 'Kaydet'}</button>
        </form>
      )}

      <section className="stat-row four">
        <div className="card stat"><IconTile icon="flame" color="#F59E0B" size={44} /><div><b>{streak}</b><span>günlük seri</span></div></div>
        <div className="card stat"><IconTile icon="check" color="#3B6CF6" size={44} /><div><b>{tasks}</b><span>görev</span></div></div>
        <div className="card stat"><IconTile icon="book" color="#14B8A6" size={44} /><div><b>{lessons}</b><span>biten konu</span></div></div>
        <div className="card stat"><IconTile icon="spark" color="#F43F5E" size={44} /><div><b>{stats.best}</b><span>en uzun seri</span></div></div>
      </section>

      <div className="prof-grid">
        <section className="card panel">
          <h2>Derslerim</h2>
          {touched.length === 0 && <p className="empty">Henüz bir derse başlamadın. <a href="/derslerim">Derslerine göz at</a></p>}
          {courses.filter((c) => c.dept === user.deptId).map((c) => {
            const s = courseStats(progress, c);
            const d = DEPARTMENTS.find((x) => x.id === c.dept);
            return (
              <a key={c.id} href={'/ders/' + c.id} className="my-course">
                <IconTile icon={LAB_ICON[c.lab]} color={d.color} size={38} />
                <span className="mc-main"><strong>{c.title}</strong><span className="bar"><i style={{ width: s.pct + '%', background: d.color }} /></span></span>
                <span className="mc-pct">%{s.pct}</span>
              </a>
            );
          })}
        </section>

        <section className="card panel">
          <h2>Çalışma takvimi</h2>
          <p className="muted sm">Son 4 hafta. Görev tamamladığın günler işaretlenir.</p>
          <Calendar days={activity.days} />
          <h2 className="mt">Rozetler</h2>
          <div className="badges">
            {BADGES.map((b) => {
              const got = b.test(stats);
              return (
                <div key={b.id} className={'badge' + (got ? ' got' : '')} title={b.desc}>
                  <span style={{ background: got ? `color-mix(in srgb, ${b.color} 15%, #fff)` : undefined, color: got ? b.color : undefined }}><Icon name={b.icon} size={18} /></span>
                  <strong>{b.title}</strong><small>{b.desc}</small>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="prof-grid">
        <section className="card panel">
          <h2>Üyelik</h2>
          {premium ? (
            <p>{user.plan.name} paketin <strong>{until}</strong> tarihine kadar aktif. Tüm konular açık.</p>
          ) : (
            <>
              <p>Ücretsiz hesapla her derste ilk konu açık. Tüm konular için bir paket seç.</p>
              <button className="btn primary" onClick={() => go('paketler')}>Paketleri gör</button>
            </>
          )}
        </section>
        <section className="card panel invite-panel">
          <h2>Arkadaşını davet et</h2>
          <p>Arkadaşın senin kodunla kayıt olursa ikiniz de <strong>1 hafta Premium</strong> kazanırsınız.</p>
          <div className="row">
            <code className="big-code">{user.code}</code>
            <button className="btn soft" onClick={() => navigator.clipboard?.writeText(user.code).then(() => setCopied(true), () => {})}>{copied ? 'Kopyalandı' : 'Kopyala'}</button>
          </div>
        </section>
      </div>

      <details className="dev danger-zone">
        <summary>Hesap ayarları</summary>
        {user.isAdmin && <label className="switch"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Tüm konuları aç (ekip önizlemesi)</label>}
        <form onSubmit={removeAccount} className="del-form">
          <p><b>Hesabımı sil.</b> Hesabın, ilerlemen, serin ve topluluk gönderilerin kalıcı olarak silinir. Bu işlem geri alınamaz.</p>
          <div className="row">
            <input value={del.text} onChange={(e) => setDel({ ...del, text: e.target.value, err: '' })} placeholder="Onay için SIL yaz" aria-label="Onay için SIL yaz" maxLength={10} />
            <button className="btn danger" type="submit" disabled={busy}>Hesabımı kalıcı olarak sil</button>
          </div>
          {del.err && <p className="form-err" role="alert">{del.err}</p>}
        </form>
      </details>
    </div>
  );
}
