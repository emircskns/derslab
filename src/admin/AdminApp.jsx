import { useEffect, useMemo, useState } from 'react';
import { ADMIN } from './credentials.js';
import { PLANS, SOCIAL, tl } from '../config.js';
import { COURSES, DEPARTMENTS } from '../content/catalog.js';
import * as db from '../data.js';
import { getEvents } from '../analytics.js';
import { lockState, registerFail, clearFails, formTimer, isBot, validators } from '../security.js';
import { Icon, IconTile, Avatar, Modal, LogoMark, Wordmark } from '../components/common.jsx';
import { Markdown } from '../components/Markdown.jsx';

const SESSION = 'dl_admin_session';
const DAY = 864e5;

async function verify(user, pass) {
  if (user.trim() !== ADMIN.user) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: Uint8Array.from(ADMIN.salt.match(/../g).map((h) => parseInt(h, 16))), iterations: ADMIN.iterations, hash: 'SHA-256' }, key, 256);
  const hex = [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return hex === ADMIN.hash;
}

const hasSession = () => { try { const s = JSON.parse(sessionStorage.getItem(SESSION) || 'null'); return !!s && s.until > Date.now(); } catch { return false; } };
const startSession = () => { try { sessionStorage.setItem(SESSION, JSON.stringify({ until: Date.now() + 2 * 3600e3 })); } catch { /* yok */ } };
const endSession = () => { try { sessionStorage.removeItem(SESSION); } catch { /* yok */ } };

const fmtDate = (t) => (t ? new Date(t).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
const download = (name, text, type = 'application/json') => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

function Login({ onOk }) {
  const [f, setF] = useState({ user: '', pass: '', hp: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [timer] = useState(() => formTimer());
  const submit = async (e) => {
    e.preventDefault();
    const l = lockState('admin');
    if (l.locked) return setErr(`Çok fazla hatalı deneme. ${l.wait} saniye sonra tekrar dene.`);
    if (isBot(f.hp) || timer.tooFast(800)) return setErr('İstek doğrulanamadı.');
    if (!f.user || !f.pass) return setErr('Kullanıcı adı ve şifre gerekli.');
    setBusy(true);
    const ok = await verify(f.user, f.pass).catch(() => false);
    setBusy(false);
    if (!ok) { registerFail('admin', 5, 5 * 60e3); return setErr('Kullanıcı adı veya şifre hatalı.'); }
    clearFails('admin');
    startSession();
    onOk();
  };
  return (
    <div className="adm-login">
      <form className="card adm-login-card" onSubmit={submit} noValidate>
        <div className="brand"><LogoMark size={40} /><Wordmark size={22} /></div>
        <h1>Yönetim paneli</h1>
        <p className="muted">Bu alan sadece DersLab ekibi içindir.</p>
        <label>Kullanıcı adı<input value={f.user} onChange={(e) => setF({ ...f, user: e.target.value })} autoComplete="username" autoCapitalize="off" /></label>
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
  { id: 'kuponlar', label: 'Kupon kodları', icon: 'tag' },
  { id: 'bolumler', label: 'Bölümler', icon: 'layers' },
  { id: 'icerik', label: 'Dersler ve içerik', icon: 'book' },
  { id: 'topluluk', label: 'Topluluk', icon: 'chat' },
  { id: 'ayarlar', label: 'Ayarlar ve yedek', icon: 'gear' },
];

// ---------------- Genel bakış ----------------
function Overview({ go }) {
  const users = db.listUsers();
  const now = Date.now();
  const premium = users.filter((u) => u.plan && u.plan.until > now).length;
  const week = users.filter((u) => now - u.createdAt < 7 * DAY).length;
  const posts = db.listPosts().filter((p) => !p.sample).length;
  const tasks = users.reduce((s, u) => s + Object.values(db.userProgress(u.email)).reduce((a, b) => a + b.length, 0), 0);
  const ev = getEvents();
  const views = ev.filter((e) => e.n === 'page_view' && now - e.t < 7 * DAY).length;
  const days = Array.from({ length: 14 }, (_, i) => {
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - (13 - i));
    const end = start.getTime() + DAY;
    return { d: start, n: users.filter((u) => u.createdAt >= start.getTime() && u.createdAt < end).length };
  });
  const max = Math.max(1, ...days.map((x) => x.n));
  const byDept = DEPARTMENTS.map((d) => ({ d, n: users.filter((u) => u.deptId === d.id).length })).filter((x) => x.n);
  return (
    <>
      <div className="adm-stats">
        <div className="card stat"><IconTile icon="users" color="#3B6CF6" size={44} /><div><b>{users.length}</b><span>toplam kullanıcı</span></div></div>
        <div className="card stat"><IconTile icon="star" color="#8B5CF6" size={44} /><div><b>{premium}</b><span>aktif premium</span></div></div>
        <div className="card stat"><IconTile icon="rocket" color="#14B8A6" size={44} /><div><b>{week}</b><span>son 7 gün kayıt</span></div></div>
        <div className="card stat"><IconTile icon="check" color="#16A34A" size={44} /><div><b>{tasks}</b><span>tamamlanan görev</span></div></div>
        <div className="card stat"><IconTile icon="chat" color="#F59E0B" size={44} /><div><b>{posts}</b><span>topluluk gönderisi</span></div></div>
        <div className="card stat"><IconTile icon="chart" color="#F43F5E" size={44} /><div><b>{views}</b><span>sayfa görüntüleme (7 gün)</span></div></div>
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
            <div key={d.id} className="hbar"><span>{d.title}</span><div className="bar"><i style={{ width: `${(n / users.length) * 100}%`, background: d.color }} /></div><b>{n}</b></div>
          ))}
        </section>
      </div>
      <section className="card adm-panel">
        <div className="adm-ph"><h2>Son kayıt olanlar</h2><button className="btn soft sm" onClick={() => go('kullanicilar')}>Tümü</button></div>
        <UserTable users={users.slice(0, 5)} compact />
      </section>
    </>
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
            const tasks = Object.values(db.userProgress(u.email)).reduce((a, b) => a + b.length, 0);
            return (
              <tr key={u.email} className={u.banned ? 'banned' : ''}>
                <td><div className="ucell"><Avatar user={u} size={32} /><div><strong>{u.name}</strong><small>{u.email}</small></div></div></td>
                <td>{u.bolum || '—'}</td>
                {!compact && <td>{u.sinif ? (u.sinif === 'hazirlik' ? 'Hazırlık' : u.sinif + '. sınıf') : '—'}</td>}
                <td>{u.banned ? <span className="tag bad">Engelli</span> : prem ? <span className="tag pro">{u.plan.name}</span> : <span className="tag">Ücretsiz</span>}</td>
                <td>{fmtDate(u.createdAt)}</td>
                {!compact && <td className="num">{tasks}</td>}
                {onManage && <td><button className="btn soft sm" onClick={() => onManage(u)}>Yönet</button></td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Users({ notify }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [sel, setSel] = useState(null);
  const [v, setV] = useState(0);
  const [grant, setGrant] = useState({ plan: 'semester', days: 120 });
  const [confirmDel, setConfirmDel] = useState(false);
  const refresh = () => setV((x) => x + 1);
  const users = useMemo(() => db.listUsers(), [v]);
  const now = Date.now();
  const list = users.filter((u) => {
    const s = (u.name + u.email + (u.bolum || '')).toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr'));
    const prem = u.plan && u.plan.until > now;
    return s && (f === 'all' || (f === 'premium' && prem) || (f === 'free' && !prem && !u.banned) || (f === 'banned' && u.banned));
  });
  const cur = sel && users.find((u) => u.email === sel);
  const act = (fn, msg) => { fn(); refresh(); notify(msg); };
  const csv = () => {
    const rows = [['Ad', 'E-posta', 'Bölüm', 'Sınıf', 'Paket', 'Bitiş', 'Kayıt'], ...users.map((u) => [u.name, u.email, u.bolum, u.sinif, u.plan?.name || 'Ücretsiz', u.plan ? fmtDate(u.plan.until) : '', fmtDate(u.createdAt)])];
    download('derslab-kullanicilar.csv', '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n'), 'text/csv');
  };
  return (
    <>
      <div className="adm-toolbar">
        <label className="search"><Icon name="search" size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad, e-posta veya bölüm ara" aria-label="Kullanıcı ara" /></label>
        <div className="seg">{[['all', 'Tümü'], ['premium', 'Premium'], ['free', 'Ücretsiz'], ['banned', 'Engelli']].map(([k, l]) => <button key={k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>)}</div>
        <button className="btn soft" onClick={csv}><Icon name="arrow" size={16} /> CSV indir</button>
      </div>
      <section className="card adm-panel"><UserTable users={list} onManage={(u) => { setSel(u.email); setConfirmDel(false); }} /></section>

      <Modal open={!!cur} onClose={() => setSel(null)} size="lg" label="Kullanıcıyı yönet">
        {cur && (
          <div className="adm-user">
            <div className="au-head"><Avatar user={cur} size={56} /><div><h2>{cur.name}</h2><p className="muted">{cur.email} · @{cur.handle}</p></div></div>
            <dl className="au-info">
              <div><dt>Bölüm</dt><dd>{cur.bolum || '—'}</dd></div>
              <div><dt>Sınıf</dt><dd>{cur.sinif || '—'}</dd></div>
              <div><dt>Kayıt</dt><dd>{fmtDate(cur.createdAt)}</dd></div>
              <div><dt>Paket</dt><dd>{cur.plan && cur.plan.until > now ? `${cur.plan.name} · ${fmtDate(cur.plan.until)}` : 'Ücretsiz'}</dd></div>
              <div><dt>Davet kodu</dt><dd>{cur.code}{cur.ref ? ` (kullandığı: ${cur.ref})` : ''}</dd></div>
              <div><dt>Seri</dt><dd>En uzun {db.userActivity(cur.email).best || 0} gün</dd></div>
            </dl>
            <div className="au-box">
              <h3>Premium ver</h3>
              <div className="row">
                <select value={grant.plan} onChange={(e) => setGrant({ ...grant, plan: e.target.value, days: (PLANS.find((p) => p.id === e.target.value)?.months || 1) * 30 })} aria-label="Paket">
                  {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="number" min="1" max="730" value={grant.days} onChange={(e) => setGrant({ ...grant, days: Math.max(1, Math.min(730, +e.target.value || 1)) })} aria-label="Gün" />
                <span className="muted">gün</span>
                <button className="btn primary" onClick={() => act(() => db.grantPlan(cur.email, grant.plan, grant.days), 'Premium tanımlandı')}>Tanımla</button>
              </div>
            </div>
            <div className="au-box">
              <h3>Bölüm</h3>
              <select value={cur.deptId || ''} onChange={(e) => { const d = DEPARTMENTS.find((x) => x.id === e.target.value); act(() => db.updateAccount(cur.email, { deptId: d.id, bolum: d.title }), 'Bölüm güncellendi'); }} aria-label="Bölüm">
                <option value="" disabled>Seçilmedi</option>
                {DEPARTMENTS.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
            <div className="au-actions">
              {cur.plan && cur.plan.until > now && <button className="btn soft" onClick={() => act(() => db.updateAccount(cur.email, { plan: null }), 'Premium kaldırıldı')}>Premium'u kaldır</button>}
              <button className="btn soft" onClick={() => act(() => db.updateAccount(cur.email, { banned: !cur.banned }), cur.banned ? 'Engel kaldırıldı' : 'Kullanıcı engellendi')}>{cur.banned ? 'Engeli kaldır' : 'Engelle'}</button>
              {!confirmDel ? <button className="btn danger" onClick={() => setConfirmDel(true)}>Hesabı sil</button>
                : <button className="btn danger" onClick={() => { db.deleteAccount(cur.email); setSel(null); refresh(); notify('Hesap silindi'); }}>Emin misin? Kalıcı olarak sil</button>}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

// ---------------- Kuponlar ----------------
const EMPTY_C = { code: '', type: 'percent', value: 10, plan: 'semester', maxUses: 0, expires: '', active: true };
function Coupons({ notify }) {
  const [v, setV] = useState(0);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const list = useMemo(() => db.listCoupons().filter((c) => !c.deleted), [v]);
  const open = (c) => { setErr(''); setEdit(c ? { ...c, expires: c.expires ? new Date(c.expires).toISOString().slice(0, 10) : '', isNew: false } : { ...EMPTY_C, isNew: true }); };
  const save = (e) => {
    e.preventDefault();
    const code = edit.code.trim().toUpperCase();
    const ve = validators.code(code);
    if (!code || ve) return setErr(ve || 'Kod gerekli.');
    if (edit.isNew && list.some((c) => c.code === code)) return setErr('Bu kod zaten var.');
    const val = +edit.value;
    if (edit.type === 'percent' && !(val >= 1 && val <= 90)) return setErr('Yüzde indirim 1 ile 90 arasında olmalı.');
    const base = PLANS.find((p) => p.id === edit.plan)?.price || 0;
    if (edit.type === 'fixed' && !(val >= 1 && val < base)) return setErr(`Sabit fiyat 1 ile ${base - 1} TL arasında olmalı.`);
    const label = edit.type === 'percent' ? `%${val} indirim` : `${PLANS.find((p) => p.id === edit.plan)?.name} paket ${tl(val)}`;
    db.saveCoupon({ code, type: edit.type, value: val, plan: edit.type === 'fixed' ? edit.plan : undefined, maxUses: Math.max(0, +edit.maxUses || 0), expires: edit.expires ? new Date(edit.expires + 'T23:59:59').getTime() : null, active: !!edit.active, label });
    setEdit(null); setV((x) => x + 1); notify('Kupon kaydedildi');
  };
  const toggle = (c) => { db.saveCoupon({ ...c, active: !c.active }); setV((x) => x + 1); };
  return (
    <>
      <div className="adm-toolbar"><p className="muted">Paketler sayfasında kullanılabilen indirim kodları.</p><button className="btn primary" onClick={() => open(null)}><Icon name="plus" size={16} /> Yeni kupon</button></div>
      <section className="card adm-panel">
        <div className="scroll">
          <table className="adm-table">
            <thead><tr><th>Kod</th><th>İndirim</th><th className="num">Kullanım</th><th>Bitiş</th><th>Durum</th><th /></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.code}>
                  <td><code className="cpn">{c.code}</code></td>
                  <td>{c.type === 'percent' ? `%${c.value}` : `${PLANS.find((p) => p.id === c.plan)?.name}: ${tl(c.value)}`}</td>
                  <td className="num">{c.uses}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                  <td>{c.expires ? fmtDate(c.expires) : 'Süresiz'}</td>
                  <td><label className="toggle"><input type="checkbox" checked={!!c.active} onChange={() => toggle(c)} /><span />{c.active ? 'Aktif' : 'Pasif'}</label></td>
                  <td className="acts"><button className="icon-btn sm" onClick={() => open(c)} aria-label="Düzenle"><Icon name="gear" size={16} /></button><button className="icon-btn sm" onClick={() => { db.deleteCoupon(c.code); setV((x) => x + 1); notify('Kupon silindi'); }} aria-label="Sil"><Icon name="x" size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Modal open={!!edit} onClose={() => setEdit(null)} label="Kupon">
        {edit && (
          <form className="adm-form" onSubmit={save} noValidate>
            <h2>{edit.isNew ? 'Yeni kupon' : 'Kuponu düzenle'}</h2>
            <label>Kod<input value={edit.code} disabled={!edit.isNew} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} placeholder="örn: VIZE15" maxLength={20} /></label>
            <div className="row2">
              <label>Tür<select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}><option value="percent">Yüzde indirim</option><option value="fixed">Pakete sabit fiyat</option></select></label>
              <label>{edit.type === 'percent' ? 'Yüzde (%)' : 'Fiyat (TL)'}<input type="number" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} /></label>
            </div>
            {edit.type === 'fixed' && <label>Paket<select value={edit.plan} onChange={(e) => setEdit({ ...edit, plan: e.target.value })}>{PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} ({tl(p.price)})</option>)}</select></label>}
            <div className="row2">
              <label>Kullanım sınırı <small>(0 = sınırsız)</small><input type="number" min="0" value={edit.maxUses} onChange={(e) => setEdit({ ...edit, maxUses: e.target.value })} /></label>
              <label>Son geçerlilik <small>(isteğe bağlı)</small><input type="date" value={edit.expires} onChange={(e) => setEdit({ ...edit, expires: e.target.value })} /></label>
            </div>
            <label className="check"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> <span>Aktif</span></label>
            {err && <p className="form-err" role="alert">{err}</p>}
            <button className="btn primary full">Kaydet</button>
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
  const save = (e) => {
    e.preventDefault();
    if (edit.title.trim().length < 3) return setErr('Bölüm adı en az 3 karakter olmalı.');
    const o = db.getOverrides();
    o.depts = { ...(o.depts || {}), [edit.id]: { title: edit.title.trim(), short: edit.short.trim(), lab: edit.lab.trim(), status: edit.status, color: edit.color } };
    db.saveOverrides(o); setEdit(null); bump(); notify('Bölüm güncellendi');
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

  const saveCourseMeta = (patch) => {
    const ov = db.getOverrides();
    ov.courses = { ...(ov.courses || {}), [cid]: { ...(ov.courses?.[cid] || {}), ...patch } };
    db.saveOverrides(ov); bump(); force((x) => x + 1);
  };
  const openLesson = (l) => { setErr(''); setTab('yaz'); setEdit({ id: l.id, custom: !!l.custom, title: l.title, minutes: l.minutes, body: l.body, hidden: !!l.hidden, tasks: l.tasks.filter((t) => !t.manual).map((t) => ({ id: t.id, title: t.title, hint: t.hint || '' })) }); };
  const newLesson = () => { setErr(''); setTab('yaz'); setEdit({ id: 'k' + Date.now().toString(36), custom: true, isNew: true, title: '', minutes: 10, body: '## Başlık\nKonu anlatımını buraya yaz.\n', hidden: false, tasks: [] }); };

  const save = (e) => {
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
    db.saveOverrides(ov); setEdit(null); bump(); force((x) => x + 1); notify('Konu kaydedildi');
  };
  const removeCustom = () => {
    const ov = db.getOverrides();
    const c = { ...(ov.courses?.[cid] || {}) };
    c.added = (c.added || []).filter((x) => x.id !== edit.id);
    ov.courses = { ...(ov.courses || {}), [cid]: c };
    db.saveOverrides(ov); setEdit(null); bump(); force((x) => x + 1); notify('Konu silindi');
  };
  const resetCourse = () => {
    const ov = db.getOverrides();
    if (ov.courses) delete ov.courses[cid];
    db.saveOverrides(ov); bump(); force((x) => x + 1); notify('Ders orijinal haline döndü');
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
          <label className="adm-inline">Ders adı<input defaultValue={course.title} key={cid + 't' + course.title} onBlur={(e) => e.target.value.trim().length >= 3 && e.target.value !== course.title && (saveCourseMeta({ title: e.target.value.trim() }), notify('Ders adı kaydedildi'))} /></label>
          <label className="adm-inline">Kısa açıklama<input defaultValue={course.desc} key={cid + 'd' + course.desc} onBlur={(e) => e.target.value.trim().length >= 5 && e.target.value !== course.desc && (saveCourseMeta({ desc: e.target.value.trim() }), notify('Açıklama kaydedildi'))} /></label>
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
  const [posts, setPosts] = useState(() => db.listPosts());
  const [txt, setTxt] = useState('');
  const save = (p) => { setPosts(p); db.savePosts(p); };
  const announce = (e) => {
    e.preventDefault();
    if (txt.trim().length < 10) return notify('Duyuru en az 10 karakter olmalı');
    save([{ id: 'a' + Date.now(), pinned: true, author: { name: 'DersLab Ekibi', handle: 'derslab', team: true }, kind: 'duyuru', text: txt.trim(), at: Date.now(), likes: [], replies: [] }, ...posts]);
    setTxt(''); notify('Duyuru yayınlandı');
  };
  return (
    <>
      <form className="card adm-panel adm-form" onSubmit={announce}>
        <h2>Duyuru yayınla</h2>
        <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={3} maxLength={500} placeholder="Tüm kullanıcılara sabitlenmiş duyuru…" aria-label="Duyuru metni" />
        <button className="btn primary">Yayınla</button>
      </form>
      <section className="card adm-panel">
        <h2>Gönderiler ({posts.length})</h2>
        {!posts.length && <p className="muted">Henüz gönderi yok. Kullanıcılar Topluluk sayfasını açtığında örnek gönderiler oluşur.</p>}
        <div className="adm-posts">
          {posts.map((p) => (
            <div key={p.id} className={'adm-post' + (p.pinned ? ' pinned' : '')}>
              <div className="ap-main">
                <div className="post-head"><strong>{p.author.name}</strong><span className="muted">@{p.author.handle} · {fmtDate(p.at)}</span>{p.pinned && <span className="tag pro">Sabit</span>}{p.sample && <span className="tag">örnek</span>}</div>
                <p>{p.text}</p>
                <small className="muted">{p.likes.length} beğeni · {p.replies.length} yanıt</small>
              </div>
              <div className="ap-acts">
                <button className="btn soft sm" onClick={() => save(posts.map((x) => (x.id === p.id ? { ...x, pinned: !x.pinned } : x)))}>{p.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}</button>
                <button className="btn danger sm" onClick={() => { save(posts.filter((x) => x.id !== p.id)); notify('Gönderi silindi'); }}>Sil</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

// ---------------- Ayarlar ----------------
function Settings({ notify, bump }) {
  const [s, setS] = useState(() => ({ socials: {}, ...db.getSettings() }));
  const [err, setErr] = useState('');
  const save = (e) => {
    e.preventDefault();
    for (const [k, v] of Object.entries(s.socials || {})) if (v && !/^https:\/\/[^\s]+\.[^\s]+/.test(v)) return setErr(`${k} bağlantısı https:// ile başlayan geçerli bir adres olmalı.`);
    setErr(''); db.saveSettings(s); bump(); notify('Ayarlar kaydedildi');
  };
  const onImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((t) => { try { db.importAll(t); bump(); notify('Yedek yüklendi'); } catch { notify('Dosya okunamadı'); } });
  };
  return (
    <>
      <form className="card adm-panel adm-form" onSubmit={save} noValidate>
        <h2>Duyuru şeridi</h2>
        <label className="check"><input type="checkbox" checked={!!s.announcementOn} onChange={(e) => setS({ ...s, announcementOn: e.target.checked })} /> <span>Sitenin üstünde göster</span></label>
        <input value={s.announcement || ''} onChange={(e) => setS({ ...s, announcement: e.target.value })} maxLength={140} placeholder="örn: Final haftasına özel FINAL20 koduyla %20 indirim!" aria-label="Duyuru metni" />
        <h2>Sosyal medya bağlantıları</h2>
        {SOCIAL.map((x) => (
          <label key={x.id}>{x.label}<input value={s.socials?.[x.id] ?? ''} onChange={(e) => setS({ ...s, socials: { ...(s.socials || {}), [x.id]: e.target.value.trim() } })} placeholder={x.url + 'derslab'} /></label>
        ))}
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn primary">Kaydet</button>
      </form>
      <section className="card adm-panel">
        <h2>Yedek ve aktarma</h2>
        <p className="muted">Tüm verileri (kullanıcılar, kuponlar, içerik düzenlemeleri, gönderiler, ayarlar) JSON olarak indir ya da yükle. İçerik düzenlemelerini kalıcı yapmak için bu dosyayı geliştiriciye gönder.</p>
        <div className="row">
          <button className="btn soft" onClick={() => download(`derslab-yedek-${new Date().toISOString().slice(0, 10)}.json`, db.exportAll())}>Yedeği indir</button>
          <label className="btn soft file-btn">Yedek yükle<input type="file" accept="application/json" onChange={onImport} /></label>
        </div>
      </section>
      <section className="card adm-panel">
        <h2>Güvenlik</h2>
        <ul className="adm-ul">
          <li>Admin şifresi kodda düz metin olarak değil, PBKDF2 özeti olarak durur. Değiştirmek için: <code>node scripts/admin-hash.mjs YENI_SIFRE</code></li>
          <li>Oturum 2 saat sonra ya da tarayıcı kapanınca biter. 5 hatalı denemede giriş 5 dakika kilitlenir.</li>
          <li>Supabase bağlanınca admin yetkisi sunucuda kontrol edilecek.</li>
        </ul>
      </section>
    </>
  );
}

export default function AdminApp() {
  const [ok, setOk] = useState(hasSession);
  const [sec, setSec] = useState('genel');
  const [toast, setToast] = useState('');
  const [, setBump] = useState(0);
  const bump = () => setBump((x) => x + 1);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    let m = document.querySelector('meta[name=robots]');
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m); }
    m.content = 'noindex, nofollow';
    return () => { m.content = 'index, follow'; };
  }, []);
  if (!ok) return <Login onOk={() => setOk(true)} />;
  const S = SECTIONS.find((x) => x.id === sec);
  const props = { notify: setToast, bump, go: setSec };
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
          <button className="btn ghost full" onClick={() => { endSession(); setOk(false); }}><Icon name="logout" size={16} /> Çıkış</button>
        </div>
      </aside>
      <main className="adm-main">
        <div className="adm-warn"><Icon name="info" size={18} /> Önizleme modu: veriler şu an bu tarayıcıda tutuluyor. Supabase bağlanınca tüm kullanıcıların verisi burada görünecek.</div>
        <h1>{S.label}</h1>
        {sec === 'genel' && <Overview {...props} />}
        {sec === 'kullanicilar' && <Users {...props} />}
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
