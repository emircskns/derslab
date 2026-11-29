import { useCallback, useEffect, useState } from 'react';
import { PLANS, SOCIAL, tl } from '../config.js';
import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import * as db from '../data.js';
import * as api from '../api.js';
import { getEvents } from '../analytics.js';
import { lockState, registerFail, clearFails, formTimer, isBot, validators } from '../security.js';
import { Icon, IconTile, Avatar, Modal, LogoMark, Wordmark } from '../components/common.jsx';
import { Markdown } from '../components/Markdown.jsx';

const DAY = 864e5;

const fmtDate = (t) => (t ? new Date(t).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const fmtTime = (t) => (t ? new Date(t).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const download = (name, text, type = 'application/json') => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

// Sunucudan veri yükleme yardımcı kancası
function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, err: '', loading: true });
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try { setState({ data: await fn(), err: '', loading: false }); }
    catch (e) { setState({ data: null, err: api.niceError(e), loading: false }); }
  }, deps); // eslint-disable-line
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}

function Loader({ s, children }) {
  if (s.loading && !s.data) return <p className="muted"><span className="spinner" /> Yükleniyor…</p>;
  if (s.err) return <div className="card adm-panel"><p className="form-err">{s.err}</p><button className="btn soft sm" onClick={s.reload}>Tekrar dene</button></div>;
  return children(s.data);
}

// Admin girişi: normal DersLab hesabıyla yapılır; yetki veritabanında (profiles.is_admin) kontrol edilir
function Login({ onOk, denied }) {
  const [f, setF] = useState({ email: '', pass: '', hp: '' });
  const [err, setErr] = useState(denied ? 'Bu hesabın yönetim yetkisi yok.' : '');
  const [busy, setBusy] = useState(false);
  const [timer] = useState(() => formTimer());
  const submit = async (e) => {
    e.preventDefault();
    const l = lockState('admin');
    if (l.locked) return setErr(`Çok fazla hatalı deneme. ${Math.ceil(l.wait / 60)} dakika sonra tekrar dene.`);
    if (isBot(f.hp) || timer.tooFast(800)) return setErr('İstek doğrulanamadı.');
    if (validators.email(f.email) || !f.pass) return setErr('E-posta ve şifre gerekli.');
    setBusy(true);
    try {
      const u = await api.signIn(f.email, f.pass);
      if (!u?.isAdmin) { registerFail('admin', 5, 5 * 60e3); setErr('Bu hesabın yönetim yetkisi yok.'); return; }
      clearFails('admin');
      onOk(u);
    } catch (x) { registerFail('admin', 5, 5 * 60e3); setErr(x.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="adm-login">
      <form className="card adm-login-card" onSubmit={submit} noValidate>
        <div className="brand"><LogoMark size={40} /><Wordmark size={22} /></div>
        <h1>Yönetim paneli</h1>
        <p className="muted">Yönetici yetkisi verilmiş DersLab hesabınla giriş yap.</p>
        <label>E-posta<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="username" autoCapitalize="off" /></label>
        <label>Şifre<input type="password" value={f.pass} onChange={(e) => setF({ ...f, pass: e.target.value })} autoComplete="current-password" /></label>
        <input className="hp" tabIndex={-1} autoComplete="off" value={f.hp} onChange={(e) => setF({ ...f, hp: e.target.value })} aria-hidden="true" />
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn primary lg full" disabled={busy}>{busy ? 'Kontrol ediliyor…' : 'Giriş yap'}</button>
        <a href="/" className="adm-back"><Icon name="left" size={16} /> Siteye dön</a>
      </form>
    </div>
  );
}

const SECTIONS = [
  { id: 'genel', label: 'Genel bakış', icon: 'grid' },
  { id: 'kullanicilar', label: 'Kullanıcılar', icon: 'users' },
  { id: 'siparisler', label: 'Siparişler', icon: 'star' },
  { id: 'kuponlar', label: 'Kupon kodları', icon: 'tag' },
  { id: 'bolumler', label: 'Bölümler', icon: 'layers' },
  { id: 'icerik', label: 'Dersler ve içerik', icon: 'book' },
  { id: 'topluluk', label: 'Topluluk', icon: 'chat' },
  { id: 'ayarlar', label: 'Ayarlar ve yedek', icon: 'gear' },
];

// ---------------- Genel bakış ----------------
const mapUser = (r) => ({ ...api.toUser(r, r.email), tasks: Number(r.task_count) || 0, days: Number(r.best_days) || 0, lastSeen: r.last_sign_in_at, confirmed: r.email_confirmed });

function Overview({ go }) {
  const st = useLoad(() => Promise.all([api.admin.stats(), api.admin.users()]));
  const now = Date.now();
  const views = getEvents().filter((e) => e.n === 'page_view' && now - e.t < 7 * DAY).length;
  return (
    <Loader s={st}>{([s, rows]) => {
      const users = rows.map(mapUser);
      const days = s.daily.map((x) => ({ d: new Date(x.day + 'T00:00:00'), n: x.n }));
      const max = Math.max(1, ...days.map((x) => x.n));
      const byDept = DEPARTMENTS.map((d) => ({ d, n: s.by_dept[d.id] || 0 })).filter((x) => x.n);
      return (
        <>
          {s.pending_orders > 0 && <button className="adm-warn link-warn" onClick={() => go('siparisler')}><Icon name="info" size={18} /> Onay bekleyen {s.pending_orders} sipariş var. İncele →</button>}
          <div className="adm-stats">
            <div className="card stat"><IconTile icon="users" color="#3B6CF6" size={44} /><div><b>{s.users}</b><span>toplam kullanıcı</span></div></div>
            <div className="card stat"><IconTile icon="star" color="#8B5CF6" size={44} /><div><b>{s.premium}</b><span>aktif premium</span></div></div>
            <div className="card stat"><IconTile icon="rocket" color="#14B8A6" size={44} /><div><b>{s.week}</b><span>son 7 gün kayıt</span></div></div>
            <div className="card stat"><IconTile icon="check" color="#16A34A" size={44} /><div><b>{s.tasks}</b><span>tamamlanan görev</span></div></div>
            <div className="card stat"><IconTile icon="chat" color="#F59E0B" size={44} /><div><b>{s.posts}</b><span>topluluk gönderisi</span></div></div>
            <div className="card stat"><IconTile icon="chart" color="#F43F5E" size={44} /><div><b>{tl(s.revenue)}</b><span>onaylı sipariş tutarı</span></div></div>
          </div>
          <div className="adm-grid2">
            <section className="card adm-panel">
              <h2>Son 14 gün kayıtlar</h2>
              <div className="mini-chart" role="img" aria-label="Son 14 günlük kayıt sayıları">
                {days.map((x) => <div key={x.d.getTime()} className="mc-col" title={`${x.d.toLocaleDateString('tr-TR')}: ${x.n}`}><i style={{ height: `${(x.n / max) * 100}%` }} /><span>{x.d.getDate()}</span></div>)}
              </div>
            </section>
            <section className="card adm-panel">
              <h2>Bölümlere göre</h2>
              {!byDept.length && <p className="muted">Henüz kayıt yok.</p>}
              {byDept.map(({ d, n }) => (
                <div key={d.id} className="hbar"><span>{d.title}</span><div className="bar"><i style={{ width: `${(n / Math.max(1, s.users)) * 100}%`, background: d.color }} /></div><b>{n}</b></div>
              ))}
              <p className="muted sm">Bu tarayıcıdaki sayfa görüntüleme (7 gün): {views}. Tüm ziyaretçi istatistikleri için Google Analytics kullan.</p>
            </section>
          </div>
          <section className="card adm-panel">
            <div className="adm-ph"><h2>Son kayıt olanlar</h2><button className="btn soft sm" onClick={() => go('kullanicilar')}>Tümü</button></div>
            <UserTable users={users.slice(0, 5)} compact />
          </section>
        </>
      );
    }}</Loader>
  );
}

// ---------------- Kullanıcılar ----------------
function UserTable({ users, onManage, compact }) {
  if (!users.length) return <p className="muted">Kullanıcı bulunamadı.</p>;
  return (
    <div className="scroll">
      <table className="adm-table">
        <thead><tr><th>Kullanıcı</th><th>Bölüm</th>{!compact && <th>Sınıf</th>}<th>Paket</th><th>Kayıt</th>{!compact && <th className="num">Görev</th>}{onManage && <th />}</tr></thead>
        <tbody>
          {users.map((u) => {
            const prem = u.plan && u.plan.until > Date.now();
            return (
              <tr key={u.id} className={u.banned ? 'banned' : ''}>
                <td><div className="ucell"><Avatar user={u} size={32} /><div><strong>{u.name}{u.isAdmin && <span className="tag pro sm-tag">Admin</span>}</strong><small>{u.email}{u.confirmed === false ? ' · doğrulanmadı' : ''}</small></div></div></td>
                <td>{u.bolum || '—'}</td>
                {!compact && <td>{u.sinif ? (u.sinif === 'hazirlik' ? 'Hazırlık' : u.sinif + '. sınıf') : '—'}</td>}
                <td>{u.banned ? <span className="tag bad">Engelli</span> : prem ? <span className="tag pro">{u.plan.name}</span> : <span className="tag">Ücretsiz</span>}</td>
                <td>{fmtDate(u.createdAt)}</td>
                {!compact && <td className="num">{u.tasks}</td>}
                {onManage && <td><button className="btn soft sm" onClick={() => onManage(u)}>Yönet</button></td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Users({ notify, me }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [sel, setSel] = useState(null);
  const [grant, setGrant] = useState({ plan: 'semester', days: 120 });
  const [confirmDel, setConfirmDel] = useState(false);
  const [busy, setBusy] = useState(false);
  const st = useLoad(() => api.admin.users().then((r) => r.map(mapUser)));
  const users = st.data || [];
  const now = Date.now();
  const list = users.filter((u) => {
    const s = (u.name + u.email + (u.bolum || '') + u.handle).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'));
    const prem = u.plan && u.plan.until > now;
    return s && (f === 'all' || (f === 'premium' && prem) || (f === 'free' && !prem && !u.banned) || (f === 'banned' && u.banned));
  });
  const cur = sel && users.find((u) => u.id === sel);
  const act = async (fn, msg) => {
    setBusy(true);
    try { await fn(); await st.reload(); notify(msg); } catch (e) { notify(api.niceError(e)); } finally { setBusy(false); }
  };
  const csv = () => {
    const rows = [['Ad', 'E-posta', 'Bölüm', 'Sınıf', 'Paket', 'Bitiş', 'Kayıt', 'Görev'], ...users.map((u) => [u.name, u.email, u.bolum, u.sinif, u.plan?.name || 'Ücretsiz', u.plan ? fmtDate(u.plan.until) : '', fmtDate(u.createdAt), u.tasks])];
    download('derslab-kullanicilar.csv', '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n'), 'text/csv');
  };
  return (
    <>
      <div className="adm-toolbar">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad, e-posta veya bölüm ara" aria-label="Kullanıcı ara" /></label>
        <div className="seg">{[['all', 'Tümü'], ['premium', 'Premium'], ['free', 'Ücretsiz'], ['banned', 'Engelli']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}</div>
        <button className="btn soft" onClick={csv} disabled={!users.length}><Icon name="arrow" size={16} /> CSV indir</button>
      </div>
      <Loader s={st}>{() => <section className="card adm-panel"><UserTable users={list} onManage={(u) => { setSel(u.id); setConfirmDel(false); }} /></section>}</Loader>

      <Modal open={!!cur} onClose={() => setSel(null)} size="lg" label="Kullanıcıyı yönet">
        {cur && (
          <div className="adm-user">
            <div className="au-head"><Avatar user={cur} size={56} /><div><h2>{cur.name}</h2><p className="muted">{cur.email} · @{cur.handle}</p></div></div>
            <dl className="au-info">
              <div><dt>Bölüm</dt><dd>{cur.bolum || '—'}</dd></div>
              <div><dt>Sınıf</dt><dd>{cur.sinif || '—'}</dd></div>
              <div><dt>Kayıt</dt><dd>{fmtDate(cur.createdAt)}</dd></div>
              <div><dt>Son giriş</dt><dd>{fmtTime(cur.lastSeen)}</dd></div>
              <div><dt>Paket</dt><dd>{cur.plan && cur.plan.until > now ? `${cur.plan.name} · ${fmtDate(cur.plan.until)}` : 'Ücretsiz'}</dd></div>
              <div><dt>Davet kodu</dt><dd>{cur.code}{cur.ref ? ` (kullandığı: ${cur.ref})` : ''}</dd></div>
              <div><dt>Çalıştığı gün</dt><dd>{cur.days}</dd></div>
              <div><dt>Görev</dt><dd>{cur.tasks}</dd></div>
            </dl>
            <div className="au-box">
              <h3>Premium ver</h3>
              <div className="row">
                <select value={grant.plan} onChange={(e) => setGrant({ ...grant, plan: e.target.value, days: (PLANS.find((p) => p.id === e.target.value)?.months || 1) * 30 })} aria-label="Paket">
                  {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="number" min="1" max="730" value={grant.days} onChange={(e) => setGrant({ ...grant, days: Math.max(1, Math.min(730, +e.target.value || 1)) })} aria-label="Gün" />
                <span className="muted">gün</span>
                <button className="btn primary" disabled={busy} onClick={() => act(() => api.admin.grant(cur.id, grant.plan, grant.days), 'Premium tanımlandı')}>Tanımla</button>
              </div>
            </div>
            <div className="au-box">
              <h3>Bölüm</h3>
              <select value={cur.deptId || ''} disabled={busy} onChange={(e) => act(() => api.admin.setProfile(cur.id, { dept_id: e.target.value }), 'Bölüm güncellendi')} aria-label="Bölüm">
                <option value="" disabled>Seçilmedi</option>
                {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
            <div className="au-actions">
              {cur.plan && cur.plan.until > now && <button className="btn soft" disabled={busy} onClick={() => act(() => api.admin.revoke(cur.id), 'Premium kaldırıldı')}>Premium'u kaldır</button>}
              {cur.id !== me.id && <button className="btn soft" disabled={busy} onClick={() => act(() => api.admin.setBanned(cur.id, !cur.banned), cur.banned ? 'Engel kaldırıldı' : 'Kullanıcı engellendi')}>{cur.banned ? 'Engeli kaldır' : 'Engelle'}</button>}
              {cur.id !== me.id && (!confirmDel ? <button className="btn danger" onClick={() => setConfirmDel(true)}>Hesabı sil</button>
                : <button className="btn danger" disabled={busy} onClick={() => act(async () => { await api.admin.deleteUser(cur.id); setSel(null); }, 'Hesap silindi')}>Emin misin? Kalıcı olarak sil</button>)}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

// ---------------- Siparişler ----------------
const STATUS = { pending: ['Bekliyor', 'warn'], approved: ['Onaylandı', 'ok'], rejected: ['Reddedildi', 'bad'], cancelled: ['İptal', ''] };
function Orders({ notify }) {
  const [f, setF] = useState('pending');
  const [busy, setBusy] = useState(null);
  const st = useLoad(() => api.admin.orders());
  const decide = async (o, approve) => {
    if (approve && !window.confirm(`${o.user.name} için ${tl(o.price)} ödemesini aldığını onaylıyor musun? Premium hemen açılacak.`)) return;
    setBusy(o.id);
    try { await api.admin.decide(o.id, approve); await st.reload(); notify(approve ? 'Sipariş onaylandı, Premium açıldı' : 'Sipariş reddedildi'); }
    catch (e) { notify(api.niceError(e)); } finally { setBusy(null); }
  };
  return (
    <>
      <p className="muted adm-note">Online ödeme bağlanana kadar kullanıcıların paket talepleri burada birikir. Ödemeyi aldıktan sonra “Onayla” de; paket kullanıcıya otomatik tanımlanır ve kupon kullanımı sayılır.</p>
      <div className="adm-toolbar"><div className="seg">{[['pending', 'Bekleyen'], ['approved', 'Onaylanan'], ['all', 'Tümü']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}</div><button className="btn soft" onClick={st.reload}>Yenile</button></div>
      <Loader s={st}>{(orders) => {
        const list = orders.filter((o) => f === 'all' || o.status === f);
        if (!list.length) return <section className="card adm-panel"><p className="muted">Bu listede sipariş yok.</p></section>;
        return (
          <section className="card adm-panel">
            <div className="scroll">
              <table className="adm-table">
                <thead><tr><th>#</th><th>Kullanıcı</th><th>Paket</th><th>Kupon</th><th className="num">Tutar</th><th>Tarih</th><th>Durum</th><th /></tr></thead>
                <tbody>
                  {list.map((o) => (
                    <tr key={o.id}>
                      <td>{o.id}</td>
                      <td><strong>{o.user.name}</strong><br /><small className="muted">{o.user.email}</small></td>
                      <td>{PLANS.find((p) => p.id === o.plan_id)?.name || o.plan_id}</td>
                      <td>{o.coupon_code ? <code className="cpn">{o.coupon_code}</code> : '—'}</td>
                      <td className="num">{tl(o.price)}</td>
                      <td>{fmtTime(o.created_at)}</td>
                      <td><span className={'tag ' + STATUS[o.status][1]}>{STATUS[o.status][0]}</span></td>
                      <td className="acts">{o.status === 'pending' && <>
                        <button className="btn primary sm" disabled={busy === o.id} onClick={() => decide(o, true)}>Onayla</button>
                        <button className="btn soft sm" disabled={busy === o.id} onClick={() => decide(o, false)}>Reddet</button>
                      </>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      }}</Loader>
    </>
  );
}

// ---------------- Kuponlar ----------------
const EMPTY_C = { code: '', type: 'percent', value: 10, plan_id: 'semester', max_uses: 0, expires: '', active: true };
function Coupons({ notify }) {
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const st = useLoad(() => api.admin.coupons());
  const list = st.data || [];
  const open = (c) => { setErr(''); setEdit(c ? { ...c, plan_id: c.plan_id || 'semester', expires: c.expires_at ? c.expires_at.slice(0, 10) : '', isNew: false } : { ...EMPTY_C, isNew: true }); };
  const save = async (e) => {
    e.preventDefault();
    const code = edit.code.trim().toUpperCase();
    const ve = validators.code(code);
    if (!code || ve) return setErr(ve || 'Kod gerekli.');
    if (edit.isNew && list.some((c) => c.code === code)) return setErr('Bu kod zaten var.');
    const val = Math.round(+edit.value);
    if (edit.type === 'percent' && !(val >= 1 && val <= 90)) return setErr('Yüzde indirim 1 ile 90 arasında olmalı.');
    const base = PLANS.find((p) => p.id === edit.plan_id)?.price || 0;
    if (edit.type === 'fixed' && !(val >= 1 && val < base)) return setErr(`Sabit fiyat 1 ile ${base - 1} TL arasında olmalı.`);
    const label = edit.type === 'percent' ? `%${val} indirim` : `${PLANS.find((p) => p.id === edit.plan_id)?.name} paket ${tl(val)}`;
    setBusy(true);
    try {
      await api.admin.saveCoupon({ code, type: edit.type, value: val, plan_id: edit.type === 'fixed' ? edit.plan_id : null, max_uses: Math.max(0, +edit.max_uses || 0), expires_at: edit.expires ? new Date(edit.expires + 'T23:59:59').toISOString() : null, active: !!edit.active, label });
      setEdit(null); await st.reload(); notify('Kupon kaydedildi');
    } catch (x) { setErr(api.niceError(x)); } finally { setBusy(false); }
  };
  const run = async (fn, msg) => { try { await fn(); await st.reload(); if (msg) notify(msg); } catch (x) { notify(api.niceError(x)); } };
  return (
    <>
      <div className="adm-toolbar"><p className="muted">Paketler sayfasında kullanılabilen indirim kodları. Kodlar sitede listelenmez, sadece doğru yazan kullanabilir.</p><button className="btn primary" onClick={() => open(null)}><Icon name="plus" size={16} /> Yeni kupon</button></div>
      <Loader s={st}>{() => (
        <section className="card adm-panel">
          <div className="scroll">
            <table className="adm-table">
              <thead><tr><th>Kod</th><th>İndirim</th><th className="num">Kullanım</th><th>Bitiş</th><th>Durum</th><th /></tr></thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.code}>
                    <td><code className="cpn">{c.code}</code></td>
                    <td>{c.type === 'percent' ? `%${c.value}` : `${PLANS.find((p) => p.id === c.plan_id)?.name}: ${tl(c.value)}`}</td>
                    <td className="num">{c.uses}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
                    <td>{c.expires_at ? fmtDate(c.expires_at) : 'Süresiz'}</td>
                    <td><label className="toggle"><input type="checkbox" checked={!!c.active} onChange={() => run(() => api.admin.saveCoupon({ ...c, active: !c.active }))} /><span />{c.active ? 'Aktif' : 'Pasif'}</label></td>
                    <td className="acts"><button className="icon-btn sm" onClick={() => open(c)} aria-label="Düzenle"><Icon name="gear" size={16} /></button><button className="icon-btn sm" onClick={() => window.confirm(`${c.code} silinsin mi?`) && run(() => api.admin.deleteCoupon(c.code), 'Kupon silindi')} aria-label="Sil"><Icon name="x" size={16} /></button></td>
                  </tr>
                ))}
                {!list.length && <tr><td colSpan={6} className="muted">Henüz kupon yok.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}</Loader>
      <Modal open={!!edit} onClose={() => setEdit(null)} label="Kupon">
        {edit && (
          <form className="adm-form" onSubmit={save} noValidate>
            <h2>{edit.isNew ? 'Yeni kupon' : 'Kuponu düzenle'}</h2>
            <label>Kod<input value={edit.code} disabled={!edit.isNew} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} placeholder="örn: VIZE15" maxLength={20} /></label>
            <div className="row2">
              <label>Tür<select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}><option value="percent">Yüzde indirim</option><option value="fixed">Pakete sabit fiyat</option></select></label>
              <label>{edit.type === 'percent' ? 'Yüzde (%)' : 'Fiyat (TL)'}<input type="number" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} /></label>
            </div>
            {edit.type === 'fixed' && <label>Paket<select value={edit.plan_id} onChange={(e) => setEdit({ ...edit, plan_id: e.target.value })}>{PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} ({tl(p.price)})</option>)}</select></label>}
            <div className="row2">
              <label>Kullanım sınırı <small>(0 = sınırsız)</small><input type="number" min="0" value={edit.max_uses} onChange={(e) => setEdit({ ...edit, max_uses: e.target.value })} /></label>
              <label>Son geçerlilik <small>(isteğe bağlı)</small><input type="date" value={edit.expires} onChange={(e) => setEdit({ ...edit, expires: e.target.value })} /></label>
            </div>
            <label className="check"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> <span>Aktif</span></label>
            {err && <p className="form-err" role="alert">{err}</p>}
            <button className="btn primary full" disabled={busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </form>
        )}
      </Modal>
    </>
  );
}

// ---------------- Bölümler ----------------
function Depts({ notify, bump }) {
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const save = async (e) => {
    e.preventDefault();
    if (edit.title.trim().length < 3) return setErr('Bölüm adı en az 3 karakter olmalı.');
    const o = db.getOverrides();
    o.depts = { ...(o.depts || {}), [edit.id]: { title: edit.title.trim(), short: edit.short.trim(), lab: edit.lab.trim(), status: edit.status, color: edit.color } };
    try { await db.saveOverrides(o); setEdit(null); bump(); notify('Bölüm güncellendi'); } catch (x) { setErr(api.niceError(x)); }
  };
  return (
    <>
      <p className="muted adm-note">Yeni bir bölümü açmak için durumunu "Açık" yapman yeterli; ancak bölümde ders yoksa öğrencilere "hazırlanıyor" mesajı gösterilir.</p>
      <div className="adm-list">
        {DEPARTMENTS.map((d) => (
          <div key={d.id} className="card adm-row">
            <IconTile icon={d.icon} color={d.color} size={44} />
            <div className="ar-main"><strong>{d.title}</strong><small>{d.lab}</small></div>
            <span className={'tag ' + (d.status === 'active' ? 'ok' : d.status === 'beta' ? 'warn' : '')}>{d.status === 'active' ? 'Açık' : d.status === 'beta' ? 'Deneme' : 'Yakında'}</span>
            <span className="muted sm">{(d.courses || []).length} ders</span>
            <button className="btn soft sm" onClick={() => { setErr(''); setEdit({ ...d, short: d.short || '' }); }}>Düzenle</button>
          </div>
        ))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} label="Bölümü düzenle">
        {edit && (
          <form className="adm-form" onSubmit={save} noValidate>
            <h2>Bölümü düzenle</h2>
            <label>Ad<input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} maxLength={60} /></label>
            <label>Kısa açıklama<input value={edit.short} onChange={(e) => setEdit({ ...edit, short: e.target.value })} maxLength={120} /></label>
            <label>Uygulama ortamı<input value={edit.lab} onChange={(e) => setEdit({ ...edit, lab: e.target.value })} maxLength={120} /></label>
            <div className="row2">
              <label>Durum<select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}><option value="active">Açık</option><option value="beta">Deneme</option><option value="soon">Yakında</option></select></label>
              <label>Renk<input type="color" value={edit.color} onChange={(e) => setEdit({ ...edit, color: e.target.value })} /></label>
            </div>
            {err && <p className="form-err" role="alert">{err}</p>}
            <button className="btn primary full">Kaydet</button>
          </form>
        )}
      </Modal>
    </>
  );
}

// ---------------- Dersler ve içerik ----------------
function Content({ notify, bump }) {
  const [cid, setCid] = useState(Object.keys(COURSES)[0]);
  const [edit, setEdit] = useState(null); // {lessonId|null, title, minutes, body, hidden, tasks, isNew}
  const [tab, setTab] = useState('yaz');
  const [err, setErr] = useState('');
  const [, force] = useState(0);
  const course = COURSES[cid];
  const o = db.getOverrides();
  const co = o.courses?.[cid] || {};

  const persist = async (ov, msg) => {
    try { await db.saveOverrides(ov); bump(); force((x) => x + 1); if (msg) notify(msg); return true; }
    catch (x) { notify(api.niceError(x)); return false; }
  };
  const saveCourseMeta = (patch, msg) => {
    const ov = db.getOverrides();
    ov.courses = { ...(ov.courses || {}), [cid]: { ...(ov.courses?.[cid] || {}), ...patch } };
    return persist(ov, msg);
  };
  const openLesson = (l) => { setErr(''); setTab('yaz'); setEdit({ id: l.id, custom: !!l.custom, title: l.title, minutes: l.minutes, body: l.body, hidden: !!l.hidden, tasks: l.tasks.filter((t) => !t.manual).map((t) => ({ id: t.id, title: t.title, hint: t.hint || '' })) }); };
  const newLesson = () => { setErr(''); setTab('yaz'); setEdit({ id: 'k' + Date.now().toString(36), custom: true, isNew: true, title: '', minutes: 10, body: '## Başlık\nKonu anlatımını buraya yaz.\n', hidden: false, tasks: [] }); };

  const save = async (e) => {
    e.preventDefault();
    if (edit.title.trim().length < 3) return setErr('Konu başlığı en az 3 karakter olmalı.');
    if (edit.body.trim().length < 20) return setErr('Konu anlatımı çok kısa.');
    const ov = db.getOverrides();
    const c = { ...(ov.courses?.[cid] || {}) };
    if (edit.custom) {
      const added = (c.added || []).filter((x) => x.id !== edit.id);
      added.push({ id: edit.id, title: edit.title.trim(), minutes: +edit.minutes || 10, body: edit.body });
      c.added = added;
      c.lessons = { ...(c.lessons || {}), [edit.id]: { hidden: edit.hidden } };
    } else {
      c.lessons = { ...(c.lessons || {}), [edit.id]: { title: edit.title.trim(), minutes: +edit.minutes || 10, body: edit.body, hidden: edit.hidden, tasks: Object.fromEntries(edit.tasks.map((t) => [t.id, { title: t.title.trim(), hint: t.hint }])) } };
    }
    ov.courses = { ...(ov.courses || {}), [cid]: c };
    if (await persist(ov, 'Konu kaydedildi')) setEdit(null);
  };
  const removeCustom = async () => {
    if (!window.confirm('Bu konu silinsin mi?')) return;
    const ov = db.getOverrides();
    const c = { ...(ov.courses?.[cid] || {}) };
    c.added = (c.added || []).filter((x) => x.id !== edit.id);
    ov.courses = { ...(ov.courses || {}), [cid]: c };
    if (await persist(ov, 'Konu silindi')) setEdit(null);
  };
  const resetCourse = () => {
    if (!window.confirm('Bu dersteki tüm düzenlemeler geri alınsın mı?')) return;
    const ov = db.getOverrides();
    if (ov.courses) delete ov.courses[cid];
    persist(ov, 'Ders orijinal haline döndü');
  };

  return (
    <>
      <div className="adm-toolbar">
        <label className="adm-select">Ders
          <select value={cid} onChange={(e) => setCid(e.target.value)}>{Object.values(COURSES).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        </label>
        <button className="btn primary" onClick={newLesson}><Icon name="plus" size={16} /> Yeni okuma konusu</button>
      </div>
      <section className="card adm-panel">
        <div className="row2">
          <label className="adm-inline">Ders adı<input defaultValue={course.title} key={cid + 't' + course.title} onBlur={(e) => e.target.value.trim().length >= 3 && e.target.value !== course.title && saveCourseMeta({ title: e.target.value.trim() }, 'Ders adı kaydedildi')} /></label>
          <label className="adm-inline">Kısa açıklama<input defaultValue={course.desc} key={cid + 'd' + course.desc} onBlur={(e) => e.target.value.trim().length >= 5 && e.target.value !== course.desc && saveCourseMeta({ desc: e.target.value.trim() }, 'Açıklama kaydedildi')} /></label>
        </div>
        <p className="muted sm">Alandan çıkınca otomatik kaydedilir. Görevlerin kontrol mantığı koddadır; burada başlık ve ipuçlarını düzenleyebilirsin.</p>
      </section>
      <div className="adm-list">
        {course.lessons.map((l, i) => (
          <div key={l.id} className={'card adm-row' + (l.hidden ? ' dim' : '')}>
            <span className="num">{i + 1}</span>
            <div className="ar-main"><strong>{l.title}</strong><small>{l.minutes} dk · {l.custom ? 'Okuma konusu' : `${l.tasks.length} görev`}{co.lessons?.[l.id] && !l.custom ? ' · düzenlendi' : ''}</small></div>
            {l.hidden ? <span className="tag">Taslak</span> : <span className="tag ok">Yayında</span>}
            <button className="btn soft sm" onClick={() => openLesson(l)}>Düzenle</button>
          </div>
        ))}
      </div>
      {(co.lessons || co.added || co.title) && <button className="btn ghost" onClick={resetCourse}>Bu dersteki tüm düzenlemeleri geri al</button>}

      <Modal open={!!edit} onClose={() => setEdit(null)} size="xl" label="Konuyu düzenle">
        {edit && (
          <form className="adm-form" onSubmit={save} noValidate>
            <h2>{edit.isNew ? 'Yeni okuma konusu' : 'Konuyu düzenle'}</h2>
            <div className="row3">
              <label>Başlık<input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} maxLength={90} /></label>
              <label>Süre (dk)<input type="number" min="1" max="180" value={edit.minutes} onChange={(e) => setEdit({ ...edit, minutes: e.target.value })} /></label>
              <label className="check mt"><input type="checkbox" checked={edit.hidden} onChange={(e) => setEdit({ ...edit, hidden: e.target.checked })} /> <span>Taslak (öğrencilere gizli)</span></label>
            </div>
            <div className="seg">{[['yaz', 'Yaz'], ['onizle', 'Önizle']].map(([k, l]) => <button type="button" key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
            {tab === 'yaz'
              ? <textarea className="md-edit" value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} rows={16} aria-label="Konu anlatımı (Markdown)" spellCheck={false} />
              : <div className="md-prev"><Markdown text={edit.body} /></div>}
            <p className="muted sm">Biçim: <code>## Başlık</code>, <code>**kalın**</code>, <code>- madde</code>, <code>```kod```</code>, <code>&gt; not kutusu</code>, tablo için <code>| a | b |</code></p>
            {edit.tasks.length > 0 && (
              <div className="task-edit">
                <h3>Görevler</h3>
                {edit.tasks.map((t, i) => (
                  <div key={t.id} className="te-row">
                    <span className="num">{i + 1}</span>
                    <input value={t.title} onChange={(e) => setEdit({ ...edit, tasks: edit.tasks.map((x) => (x.id === t.id ? { ...x, title: e.target.value } : x)) })} aria-label={`Görev ${i + 1} başlığı`} />
                    <input value={t.hint} onChange={(e) => setEdit({ ...edit, tasks: edit.tasks.map((x) => (x.id === t.id ? { ...x, hint: e.target.value } : x)) })} placeholder="İpucu" aria-label={`Görev ${i + 1} ipucu`} />
                  </div>
                ))}
              </div>
            )}
            {err && <p className="form-err" role="alert">{err}</p>}
            <div className="am-actions">
              {edit.custom && !edit.isNew && <button type="button" className="btn danger" onClick={removeCustom}>Konuyu sil</button>}
              <button className="btn primary grow">Kaydet</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}

// ---------------- Topluluk ----------------
function Community({ notify }) {
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const st = useLoad(() => api.admin.posts());
  const run = async (fn, msg) => { setBusy(true); try { await fn(); await st.reload(); if (msg) notify(msg); } catch (x) { notify(api.niceError(x)); } finally { setBusy(false); } };
  const announce = (e) => {
    e.preventDefault();
    const t = txt.trim();
    if (t.length < 10) return notify('Duyuru en az 10 karakter olmalı');
    run(async () => { await api.createPost(t, 'duyuru', true); setTxt(''); }, 'Duyuru yayınlandı');
  };
  return (
    <>
      <form className="card adm-panel adm-form" onSubmit={announce}>
        <h2>Duyuru yayınla</h2>
        <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={3} maxLength={600} placeholder="Tüm kullanıcılara sabitlenmiş duyuru…" aria-label="Duyuru metni" />
        <button className="btn primary" disabled={busy}>Yayınla</button>
      </form>
      <Loader s={st}>{(posts) => (
        <section className="card adm-panel">
          <h2>Gönderiler ({posts.length})</h2>
          {!posts.length && <p className="muted">Henüz gönderi yok.</p>}
          <div className="adm-posts">
            {posts.map((p) => (
              <div key={p.id} className={'adm-post' + (p.pinned ? ' pinned' : '')}>
                <div className="ap-main">
                  <div className="post-head"><strong>{p.author.name}</strong><span className="muted">@{p.author.handle} · {fmtTime(p.created_at)}</span>{p.pinned && <span className="tag pro">Sabit</span>}{p.kind === 'duyuru' && <span className="tag">duyuru</span>}</div>
                  <p>{p.text}</p>
                  <small className="muted">{p.like_count} beğeni · {p.replies.length} yanıt</small>
                </div>
                <div className="ap-acts">
                  <button className="btn soft sm" disabled={busy} onClick={() => run(() => api.setPinned(p.id, !p.pinned))}>{p.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}</button>
                  <button className="btn danger sm" disabled={busy} onClick={() => window.confirm('Gönderi silinsin mi?') && run(() => api.deletePost(p.id), 'Gönderi silindi')}>Sil</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}</Loader>
    </>
  );
}

// ---------------- Ayarlar ----------------
function Settings({ notify, bump }) {
  const [s, setS] = useState(() => ({ socials: {}, ...db.getSettings() }));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    for (const [k, v] of Object.entries(s.socials || {})) if (v && !/^https:\/\/[^\s]+\.[^\s]+/.test(v)) return setErr(`${k} bağlantısı https:// ile başlayan geçerli bir adres olmalı.`);
    if ((s.announcement || '').length > 160) return setErr('Duyuru en fazla 160 karakter olabilir.');
    setErr(''); setBusy(true);
    try { await db.saveSettings(s); bump(); notify('Ayarlar kaydedildi, sitede hemen görünür'); }
    catch (x) { setErr(api.niceError(x)); } finally { setBusy(false); }
  };
  const onImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm('Yedekteki içerik ve ayarlar şu anki halin üzerine yazılsın mı?')) return;
    file.text().then(async (t) => { try { await db.importContent(t); bump(); setS({ socials: {}, ...db.getSettings() }); notify('Yedek yüklendi'); } catch (x) { notify(x instanceof SyntaxError ? 'Dosya okunamadı' : api.niceError(x)); } });
  };
  return (
    <>
      <form className="card adm-panel adm-form" onSubmit={save} noValidate>
        <h2>Duyuru şeridi</h2>
        <label className="check"><input type="checkbox" checked={!!s.announcementOn} onChange={(e) => setS({ ...s, announcementOn: e.target.checked })} /> <span>Sitenin üstünde kayan yazı olarak göster</span></label>
        <input value={s.announcement || ''} onChange={(e) => setS({ ...s, announcement: e.target.value })} maxLength={160} placeholder="örn: Final haftasına özel FINAL20 koduyla %20 indirim!" aria-label="Duyuru metni" />
        <h2>Sosyal medya bağlantıları</h2>
        {SOCIAL.map((x) => (
          <label key={x.id}>{x.label}<input value={s.socials?.[x.id] ?? ''} onChange={(e) => setS({ ...s, socials: { ...(s.socials || {}), [x.id]: e.target.value.trim() } })} placeholder={x.url + 'derslab'} /></label>
        ))}
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </form>
      <section className="card adm-panel">
        <h2>İçerik yedeği</h2>
        <p className="muted">Bölüm, ders ve konu düzenlemeleri ile site ayarlarını JSON olarak indir ya da geri yükle. Kullanıcı verileri veritabanında güvende; tam veritabanı yedeği Supabase panelinden alınır.</p>
        <div className="row">
          <button className="btn soft" onClick={() => download(`derslab-icerik-${new Date().toISOString().slice(0, 10)}.json`, db.exportContent())}>Yedeği indir</button>
          <label className="btn soft file-btn">Yedek yükle<input type="file" accept="application/json" onChange={onImport} /></label>
        </div>
      </section>
      <section className="card adm-panel">
        <h2>Güvenlik</h2>
        <ul className="adm-ul">
          <li>Yönetim yetkisi veritabanında (profiles.is_admin) tutulur ve her işlemde sunucuda kontrol edilir. Ön yüzde şifre ya da gizli anahtar yoktur.</li>
          <li>Yeni yönetici eklemek için Supabase SQL Editor'da: <code>update profiles set is_admin = true where id = (select id from auth.users where email = '...');</code></li>
          <li>Tüm tablolarda satır düzeyi güvenlik (RLS) açık: kullanıcılar sadece kendi verisini görebilir.</li>
        </ul>
      </section>
    </>
  );
}

export default function AdminApp() {
  const [me, setMe] = useState(null);
  const [checking, setChecking] = useState(() => api.hasStoredSession());
  const [denied, setDenied] = useState(false);
  const [sec, setSec] = useState('genel');
  const [toast, setToast] = useState('');
  const [, setBump] = useState(0);
  const bump = () => setBump((x) => x + 1);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2600); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    let m = document.querySelector('meta[name=robots]');
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
    m.content = 'noindex, nofollow';
    return () => { m.content = 'index, follow'; };
  }, []);
  // Sitede zaten admin hesabıyla giriş yapılmışsa doğrudan aç
  useEffect(() => {
    if (!checking) return;
    api.currentUser().then((u) => { if (u?.isAdmin) setMe(u); else if (u) setDenied(true); }).catch(() => {}).finally(() => setChecking(false));
  }, []); // eslint-disable-line
  if (checking) return <div className="adm-login"><p className="muted"><span className="spinner" /> Kontrol ediliyor…</p></div>;
  if (!me) return <Login onOk={setMe} denied={denied} />;
  const S = SECTIONS.find((x) => x.id === sec);
  const props = { notify: setToast, bump, go: setSec, me };
  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="brand"><LogoMark size={34} /><span className="adm-brand">Yönetim</span></div>
        <nav>
          {SECTIONS.map((x) => (
            <button key={x.id} className={'nav-item' + (sec === x.id ? ' cur' : '')} onClick={() => setSec(x.id)}><Icon name={x.icon} size={19} /><span>{x.label}</span></button>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a className="btn soft full" href="/">Siteye git</a>
          <button className="btn ghost full" onClick={async () => { await api.signOut(); setMe(null); }}><Icon name="logout" size={16} /> Çıkış</button>
        </div>
      </aside>
      <main className="adm-main">
        <div className="adm-top"><h1>{S.label}</h1><span className="muted sm">{me.name} · {me.email}</span></div>
        {sec === 'genel' && <Overview {...props} />}
        {sec === 'kullanicilar' && <Users {...props} />}
        {sec === 'siparisler' && <Orders {...props} />}
        {sec === 'kuponlar' && <Coupons {...props} />}
        {sec === 'bolumler' && <Depts {...props} />}
        {sec === 'icerik' && <Content {...props} />}
        {sec === 'topluluk' && <Community {...props} />}
        {sec === 'ayarlar' && <Settings {...props} />}
      </main>
      {toast && <div className="app-toast" role="status"><span className="toast-dot" />{toast}</div>}
    </div>
  );
}
