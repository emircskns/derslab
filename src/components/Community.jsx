import { useCallback, useEffect, useMemo, useState } from 'react';
import { store } from '../store.js';
import { dayKey } from '../auth.js';
import { checkText, rateLimit } from '../security.js';
import { track } from '../analytics.js';
import { getFeed, createPost, deletePost, setPinned, createReply, like as likeApi, niceError } from '../api.js';
import { DEPARTMENTS } from '../content/catalog.js';
import { Icon, Avatar, LogoMark, timeAgo } from './common.jsx';

const TAGS = ['genel', 'isletimsistemleri', 'c', 'sql', 'devre', 'final'];
const KINDS = { soru: 'Soru', not: 'Not paylaşımı', sohbet: 'Sohbet', duyuru: 'Duyuru' };

const H = 3600 * 1000;
const SEED = () => [
  { id: 's0', pinned: true, author: { name: 'DersLab Ekibi', handle: 'derslab', color: '#14161F', team: true }, kind: 'duyuru', text: 'Topluluk deneme sürümünde. Takıldığın yeri sor, bildiğini anlat. Gönderine #sql, #c, #devre gibi etiketler eklersen doğru kişilere ulaşır. Günün sorusunu çözmek de serine sayılır.', at: Date.now() - 20 * H, likes: [], replies: [] },
  { id: 's1', sample: true, author: { name: 'Örnek kullanıcı', handle: 'ornek1', color: '#D9F5EC', bolum: 'Bilgisayar Programcılığı' }, kind: 'soru', text: 'chmod 755 ile 775 arasındaki fark tam olarak ne? Grup izni kısmını karıştırıyorum. #isletimsistemleri', at: Date.now() - 5 * H, likes: [], replies: [{ author: { name: 'Örnek kullanıcı', handle: 'ornek2', color: '#FFE7CC' }, text: 'Ortadaki rakam grup izni. 5 = okuma + çalıştırma, 7 = okuma + yazma + çalıştırma. Yani 775\'te grup da dosyaya yazabiliyor.', at: Date.now() - 4 * H }] },
  { id: 's2', sample: true, author: { name: 'Örnek kullanıcı', handle: 'ornek3', color: '#FDE2E7', bolum: 'Elektrik' }, kind: 'not', text: 'LED hesabı için kısa not: R = (Vkaynak − Vled) / I. 9 V pil, 2 V LED, 10 mA için 700 Ω çıkıyor, en yakın standart değer 680 Ω. #devre', at: Date.now() - 9 * H, likes: [], replies: [] },
  { id: 's3', sample: true, author: { name: 'Örnek kullanıcı', handle: 'ornek4', color: '#DCE6FF', bolum: 'Bilgisayar Programcılığı' }, kind: 'soru', text: 'WHERE ile HAVING ne zaman kullanılıyor? AVG yazınca WHERE hata veriyor. #sql #final', at: Date.now() - 26 * H, likes: [], replies: [] },
];

const QUESTIONS = [
  { q: '`chmod 754 dosya` komutundan sonra "diğerleri" ne yapabilir?', opts: ['Okuyabilir', 'Okuyup yazabilir', 'Hiçbir şey', 'Çalıştırabilir'], a: 0, why: '7-5-4 → sahip rwx, grup r-x, diğerleri r-- (4 = sadece okuma).' },
  { q: 'C\'de `7 / 2` ifadesinin sonucu nedir?', opts: ['3.5', '3', '4', 'Hata verir'], a: 1, why: 'İki tam sayı bölünürse sonuç tam sayıdır; ondalık kısım atılır.' },
  { q: 'Gruplanmış sonuçları filtrelemek için hangisi kullanılır?', opts: ['WHERE', 'ORDER BY', 'HAVING', 'DISTINCT'], a: 2, why: 'WHERE satırları, HAVING grupları filtreler. AVG gibi fonksiyonlar HAVING ile kullanılır.' },
  { q: '9 V pil ve 2 V LED ile 10 mA akım için yaklaşık hangi direnç gerekir?', opts: ['220 Ω', '470 Ω', '700 Ω', '10 kΩ'], a: 2, why: 'R = (9 − 2) / 0,01 = 700 Ω. Standart değer olarak 680 Ω seçilir.' },
  { q: 'Linux\'ta bir sürecin numarasına ne denir?', opts: ['UID', 'PID', 'GID', 'TTY'], a: 1, why: 'Process ID (PID). kill komutu bu numarayla çalışır.' },
  { q: 'Hangisi bir DML komutudur?', opts: ['CREATE', 'DROP', 'UPDATE', 'ALTER'], a: 2, why: 'DML veriyi değiştirir: INSERT, UPDATE, DELETE. CREATE/ALTER/DROP ise DDL\'dir.' },
  { q: 'Seri bağlı iki dirençte hangisi her iki dirençte de aynıdır?', opts: ['Gerilim', 'Akım', 'Güç', 'Hiçbiri'], a: 1, why: 'Seri bağlantıda tek yol vardır, bu yüzden aynı akım geçer.' },
];

function Rich({ text }) {
  return <>{text.split(/(#[\wçğıöşüÇĞİÖŞÜ]+)/g).map((p, i) => (p.startsWith('#') ? <span key={i} className="hash">{p}</span> : p))}</>;
}

// Sunucudan gelen gönderiyi ekran modeline çevir
const toPost = (x) => ({
  id: x.id, kind: x.kind, text: x.text, pinned: x.pinned, at: new Date(x.created_at).getTime(),
  author: { ...x.author, team: x.author.team && x.kind === 'duyuru', bolum: DEPARTMENTS.find((d) => d.id === x.author.dept_id)?.title },
  likeCount: x.like_count ?? 0, liked: !!x.liked,
  replies: (x.replies || []).map((r) => ({ id: r.id, text: r.text, at: new Date(r.created_at).getTime(), author: r.author })),
});

function Post({ p, user, onLike, onReply, onDelete, onPin }) {
  const [open, setOpen] = useState(false);
  const [txt, setTxt] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = user && p.author.id === user.id;
  const send = async (e) => {
    e.preventDefault();
    if (!txt.trim() || busy) return;
    setBusy(true);
    const ok = await onReply(p.id, txt.trim());
    setBusy(false);
    if (ok) setTxt('');
  };
  return (
    <article className={'post' + (p.pinned ? ' pinned' : '')}>
      {p.author.team ? <LogoMark size={42} /> : <Avatar user={p.author} size={42} />}
      <div className="post-body">
        <div className="post-head">
          <strong>{p.author.team ? 'DersLab Ekibi' : p.author.name}</strong>
          {p.author.team && <span className="tag pro">Ekip</span>}
          <span className="muted">@{p.author.handle} · {timeAgo(p.at)}</span>
          {p.kind && <span className={'kind k-' + p.kind}>{KINDS[p.kind]}</span>}
          {p.sample && <span className="tag">örnek</span>}
          {p.pinned && <span className="muted sm">· sabitlendi</span>}
        </div>
        <p className="post-text"><Rich text={p.text} /></p>
        <div className="post-acts">
          <button className={'pa' + (open ? ' on' : '')} onClick={() => setOpen(!open)}><Icon name="reply" size={17} /> {p.replies.length || ''}<span className="sr">Yanıtla</span></button>
          <button className={'pa like' + (p.liked ? ' on' : '')} onClick={() => onLike(p)} aria-pressed={p.liked}><Icon name="heart" size={17} /> {p.likeCount || ''}<span className="sr">Beğen</span></button>
          {user?.isAdmin && <button className="pa" onClick={() => onPin(p)}>{p.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}</button>}
          {(mine || user?.isAdmin) && <button className="pa" onClick={() => onDelete(p.id)}>Sil</button>}
        </div>
        {(open || p.replies.length > 0) && (
          <div className="replies">
            {p.replies.map((r, i) => (
              <div key={r.id || i} className="reply">
                <Avatar user={r.author} size={28} />
                <div><span className="post-head"><strong>{r.author.name}</strong><span className="muted">@{r.author.handle} · {timeAgo(r.at)}</span></span><p><Rich text={r.text} /></p></div>
              </div>
            ))}
            {open && (
              <form className="reply-form" onSubmit={send}>
                <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Yanıtını yaz…" maxLength={280} aria-label="Yanıt" />
                <button className="btn primary sm" type="submit" disabled={!txt.trim() || busy}>Yanıtla</button>
              </form>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function DailyQuestion({ user, markActive }) {
  const idx = Math.floor(new Date(dayKey()).getTime() / 864e5) % QUESTIONS.length;
  const q = QUESTIONS[idx];
  const key = 'dq_' + user.id;
  const [ans, setAns] = useState(() => { const s = store.get(key, null); return s && s.day === dayKey() ? s.choice : null; });
  const pick = (i) => {
    if (ans != null) return;
    setAns(i);
    store.set(key, { day: dayKey(), choice: i });
    if (i === q.a) markActive?.();
  };
  return (
    <section className="rail-card">
      <h3><Icon name="spark" size={18} /> Günün sorusu</h3>
      <p className="dq-q">{q.q.replace(/`/g, '')}</p>
      <div className="dq-opts">
        {q.opts.map((o, i) => (
          <button key={o} onClick={() => pick(i)} disabled={ans != null} className={ans == null ? '' : i === q.a ? 'right' : i === ans ? 'wrong' : ''}>{o}</button>
        ))}
      </div>
      {ans != null && <p className="dq-why"><strong>{ans === q.a ? 'Doğru! Serine eklendi.' : 'Bu sefer olmadı.'}</strong> {q.why}</p>}
    </section>
  );
}

export default function Community({ user, streak, go, requireAuth, markActive, notify }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const [formErr, setFormErr] = useState('');
  const [kind, setKind] = useState('soru');
  const [tag, setTag] = useState('genel');
  const [filter, setFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState(null);

  const load = useCallback(async () => {
    try { setPosts((await getFeed()).map(toPost)); setLoadErr(''); }
    catch (x) { setLoadErr(niceError(x)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (user) load(); }, [user?.id, load]); // eslint-disable-line

  const trending = useMemo(() => {
    const m = {};
    posts.forEach((p) => [p.text, ...p.replies.map((r) => r.text)].join(' ').match(/#[\wçğıöşü]+/gi)?.forEach((h) => { m[h.toLowerCase()] = (m[h.toLowerCase()] || 0) + 1; }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [posts]);

  if (!user) {
    return (
      <div className="page">
        <header className="page-head"><h1>Topluluk</h1><p className="lead">Sadece kayıtlı öğrencilere açık. Soru sor, not paylaş, günün sorusunu çöz.</p></header>
        <div className="locked-feed">
          <div className="lf-blur" aria-hidden="true">{SEED().slice(0, 3).map((p) => <Post key={p.id} p={p} user={null} onLike={() => {}} onReply={() => {}} onDelete={() => {}} onPin={() => {}} />)}</div>
          <div className="lf-cta">
            <div className="lf-box">
            <span className="gate-icon"><Icon name="users" size={26} /></span>
            <h2>Topluluğa katıl</h2>
            <p>Ücretsiz hesapla gönderi paylaşabilir, yanıt yazabilir ve günlük seri kazanabilirsin.</p>
            <div className="cta center">
              <button className="btn primary" onClick={() => requireAuth('topluluk')}>Ücretsiz kayıt ol</button>
              <button className="btn soft" onClick={() => requireAuth('topluluk', 'giris')}>Giriş yap</button>
            </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const share = async (e) => {
    e.preventDefault();
    const t = text.trim();
    const bad = checkText(t, { min: 5 });
    if (bad) return setFormErr(bad);
    const rl = rateLimit('post_' + user.id, 5, 10 * 60 * 1000);
    if (!rl.ok) return setFormErr(`Çok hızlı paylaşıyorsun. ${Math.ceil(rl.wait / 60)} dakika sonra tekrar dene.`);
    const withTag = tag !== 'genel' && !t.toLowerCase().includes('#' + tag) && t.length + tag.length < 278 ? `${t} #${tag}` : t;
    setSending(true); setFormErr('');
    try {
      await createPost(withTag, kind, kind === 'duyuru');
      track('post_create', { kind });
      setText('');
      await load();
    } catch (x) { setFormErr(niceError(x)); }
    finally { setSending(false); }
  };
  const like = async (p) => {
    const on = !p.liked;
    setPosts((all) => all.map((x) => (x.id === p.id ? { ...x, liked: on, likeCount: x.likeCount + (on ? 1 : -1) } : x)));
    try { await likeApi(p.id, on, user.id); } catch { load(); }
  };
  const reply = async (id, t) => {
    const bad = checkText(t, { min: 2 });
    if (bad) { alertMsg(bad); return false; }
    try { await createReply(id, t); await load(); return true; } catch (x) { alertMsg(niceError(x)); return false; }
  };
  const del = async (id) => {
    if (!window.confirm('Bu gönderi silinsin mi?')) return;
    try { await deletePost(id); setPosts((all) => all.filter((x) => x.id !== id)); } catch (x) { alertMsg(niceError(x)); }
  };
  const pin = async (p) => {
    try { await setPinned(p.id, !p.pinned); await load(); } catch (x) { alertMsg(niceError(x)); }
  };
  const alertMsg = (m) => notify ? notify(m) : setFormErr(m);

  let list = [...posts].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.at - a.at);
  if (filter === 'soru') list = list.filter((p) => p.kind === 'soru');
  if (filter === 'bolum') list = list.filter((p) => p.author.bolum && p.author.bolum === user.bolum);
  if (filter === 'mine') list = list.filter((p) => p.author.id === user.id);
  if (tagFilter) list = list.filter((p) => p.text.toLowerCase().includes(tagFilter));

  return (
    <div className="page community">
      <header className="page-head row-head">
        <div><h1>Topluluk</h1><p className="lead">Kayıtlı öğrencilere özel akış. Soru sor, not paylaş, birbirinize yardım edin.</p></div>
      </header>
      <div className="comm-grid">
        <div className="feed">
          <form className="composer" onSubmit={share}>
            <Avatar user={user} size={44} />
            <div className="cmp-main">
              <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Neye takıldın? Bir soru sor ya da not paylaş…" maxLength={280} rows={3} aria-label="Gönderi" />
              <div className="cmp-bar">
                <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Gönderi türü">
                  {Object.entries(KINDS).filter(([k]) => k !== 'duyuru' || user.isAdmin).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Etiket">
                  {TAGS.map((t) => <option key={t} value={t}>#{t}</option>)}
                </select>
                <span className={'count' + (text.length > 260 ? ' warn' : '')}>{280 - text.length}</span>
                <button className="btn primary sm" type="submit" disabled={!text.trim() || sending}><Icon name="send" size={15} /> {sending ? 'Gönderiliyor…' : 'Paylaş'}</button>
              </div>
              {formErr && <p className="form-err" role="alert">{formErr}</p>}
            </div>
          </form>
          <div className="seg" role="tablist" aria-label="Akış filtresi">
            {[['all', 'Tümü'], ['soru', 'Sorular'], ['bolum', 'Bölümüm'], ['mine', 'Gönderilerim']].map(([k, v]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{v}</button>)}
            {tagFilter && <button className="on" onClick={() => setTagFilter(null)}>{tagFilter} ✕</button>}
          </div>
          <div className="posts">
            {loading && <p className="muted"><span className="spinner" /> Akış yükleniyor…</p>}
            {loadErr && <div className="empty">{loadErr} <button className="link" onClick={load}>Tekrar dene</button></div>}
            {list.map((p) => <Post key={p.id} p={p} user={user} onLike={like} onReply={reply} onDelete={del} onPin={pin} />)}
            {!loading && !loadErr && !list.length && <p className="empty">Burada henüz gönderi yok. İlk soruyu sen sor.</p>}
          </div>
        </div>
        <aside className="rail">
          <section className="rail-card streak-card">
            <div><Icon name="flame" size={26} /></div>
            <div><b>{streak} gün</b><span>günlük serin</span></div>
            <button className="link" onClick={() => go('profil')}>Takvim</button>
          </section>
          <DailyQuestion user={user} markActive={markActive} />
          <section className="rail-card">
            <h3>Gündem</h3>
            <div className="trend">
              {trending.map(([h, n]) => <button key={h} onClick={() => setTagFilter(h)}><span className="hash">{h}</span><small>{n} gönderi</small></button>)}
            </div>
          </section>
          <section className="rail-card muted-card">
            <h3>Topluluk kuralları</h3>
            <ul><li>Saygılı ol, kimseyi küçümseme.</li><li>Sınav sırasında soru-cevap paylaşma.</li><li>Hocaların materyallerini izinsiz paylaşma.</li></ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
