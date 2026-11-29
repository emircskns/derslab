import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DEPARTMENTS } from '../content/catalog.js';
import { lessonAccess, PLANS, tl } from '../config.js';
import { Inline, Icon, lessonKey, canOpen } from './common.jsx';
import { Markdown } from './Markdown.jsx';
import { track } from '../analytics.js';

// Ortamlar ihtiyaç anında yüklenir (ana sayfa hızlı açılsın diye)
const LABS = {
  terminal: lazy(() => import('../labs/terminal/TerminalLab.jsx')),
  c: lazy(() => import('../labs/c/CLab.jsx')),
  sql: lazy(() => import('../labs/sql/SqlLab.jsx')),
  circuit: lazy(() => import('../labs/circuit/CircuitLab.jsx')),
};

function ReadingLab({ lesson, onPass, done }) {
  return (
    <div className="card reading-lab">
      <span className="gate-icon"><Icon name="book" size={26} /></span>
      <h3>Okuma konusu</h3>
      <p className="muted">Bu konuda uygulama ortamı yok. Konu anlatımını okuduktan sonra tamamlandı olarak işaretle.</p>
      <button className="btn primary" disabled={done} onClick={() => onPass('oku')}>{done ? 'Tamamlandı' : 'Konuyu okudum'} <Icon name="check" size={16} /></button>
    </div>
  );
}

const LabLoading = () => <div className="lab lab-loading"><span className="spinner light" /> Ortam hazırlanıyor…</div>;

function Gate({ index, course, user, go, requireAuth }) {
  const lesson = course.lessons[index];
  const target = `konu-${course.id}-${index + 1}`;
  return (
    <div className="page">
      <p className="crumbs"><a href={'/ders/' + course.id}>{course.title}</a> <span>/</span> Konu {index + 1}</p>
      <div className="gate">
        <span className="gate-icon"><Icon name="lock" size={28} /></span>
        <h1>{lesson.title}</h1>
        {!user ? (
          <>
            <p className="lead">Konuları açmak için ücretsiz hesap oluştur. {lessonAccess(index) === 'free' ? 'Bu konu kayıt olunca ücretsiz.' : 'Her derste ilk konu ücretsiz.'}</p>
            <div className="cta center">
              <button className="btn primary lg" onClick={() => requireAuth(target, 'kayit')}>Ücretsiz kayıt ol</button>
              <button className="btn soft lg" onClick={() => requireAuth(target, 'giris')}>Giriş yap</button>
            </div>
          </>
        ) : (
          <>
            <p className="lead">Bu konu Premium paketlerde. Tüm bölümler, tüm dersler ve tüm ortamlar aylık {tl(PLANS[0].price)}, dönemlik {tl(PLANS[1].price)}.</p>
            <div className="cta center"><button className="btn primary lg" onClick={() => go('paketler')}>Paketleri gör</button></div>
          </>
        )}
      </div>
    </div>
  );
}

export default function LessonPage({ course, index, progress, setProgress, user, premium, demo, go, requireAuth, markActive }) {
  const lesson = course.lessons[index];
  const key = lessonKey(course, lesson);
  const done = progress[key] || [];
  const [active, setActive] = useState(() => lesson.tasks.find((t) => !done.includes(t.id))?.id || lesson.tasks[0].id);
  const [tab, setTab] = useState('lab');
  const [showHint, setShowHint] = useState(false);
  const [flash, setFlash] = useState('');
  const doneRef = useRef(done);
  doneRef.current = done;

  const allowed = canOpen(index, { user, premium, demo });
  const dept = DEPARTMENTS.find((d) => d.id === course.dept);

  const markDone = useCallback((ids) => {
    const fresh = ids.filter((id) => !doneRef.current.includes(id));
    if (!fresh.length) return;
    const next = [...doneRef.current, ...fresh];
    doneRef.current = next;
    setProgress((p) => ({ ...p, [key]: next }));
    markActive?.();
    track('task_complete', { course: course.id, lesson: lesson.id, task: fresh[0] });
    if (next.length === lesson.tasks.length) track('lesson_complete', { course: course.id, lesson: lesson.id });
    const t = lesson.tasks.find((x) => x.id === fresh[0]);
    setFlash(t.title.replace(/`/g, ''));
    // C'de editör içeriği değişeceği için otomatik geçme; kullanıcı "Sonraki görev"e basar
    const nextTask = lesson.tasks.find((x) => !next.includes(x.id));
    if (nextTask && course.lab !== 'c') { setActive(nextTask.id); setShowHint(false); }
  }, [key, lesson, setProgress, course.lab, course.id, markActive]);

  const goNextTask = useCallback(() => {
    const t = lesson.tasks.find((x) => !doneRef.current.includes(x.id));
    if (t) { setActive(t.id); setShowHint(false); }
  }, [lesson]);

  const onState = useCallback((state) => {
    const ids = lesson.tasks.filter((t) => t.check && !doneRef.current.includes(t.id) && (() => { try { return t.check(state); } catch { return false; } })()).map((t) => t.id);
    markDone(ids);
  }, [lesson, markDone]);

  const onPass = useCallback((id) => markDone([id]), [markDone]);

  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(''), 2600); return () => clearTimeout(t); }, [flash]);

  if (!allowed) return <Gate index={index} course={course} user={user} go={go} requireAuth={requireAuth} />;

  const complete = done.length === lesson.tasks.length;
  const nextIndex = index + 1 < course.lessons.length ? index + 1 : null;
  const nextOpen = nextIndex != null && canOpen(nextIndex, { user, premium, demo });

  const Lab = lesson.custom ? null : LABS[course.lab];
  const activeTask = lesson.tasks.find((t) => t.id === active) || lesson.tasks[0];
  const ai = lesson.tasks.indexOf(activeTask);

  const goNext = () => {
    if (nextIndex == null) return go('ders-' + course.id);
    if (nextOpen) return go(`konu-${course.id}-${nextIndex + 1}`);
    go('paketler');
  };

  return (
    <div className="lesson">
      <div className="lesson-top">
        <p className="crumbs"><a href={'/bolum/' + dept.id}>{dept.title}</a> <span>/</span> <a href={'/ders/' + course.id}>{course.title}</a> <span>/</span> Konu {index + 1}</p>
        <div className="lt-row">
          <h1>{lesson.title}</h1>
          <div className="lt-prog" aria-label="İlerleme">
            <div className="bar"><i style={{ width: `${(done.length / lesson.tasks.length) * 100}%` }} /></div>
            <span>{done.length}/{lesson.tasks.length} görev</span>
          </div>
        </div>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'read'} className={tab === 'read' ? 'on' : ''} onClick={() => setTab('read')}>Konu anlatımı</button>
          <button role="tab" aria-selected={tab === 'lab'} className={tab === 'lab' ? 'on' : ''} onClick={() => setTab('lab')}>Uygulama ({done.length}/{lesson.tasks.length})</button>
        </div>
      </div>

      <div className={'lesson-grid tab-' + tab}>
        <article className="lesson-col">
          <Markdown text={lesson.body} />
          <h2 className="tasks-h">Görevler</h2>
          <ol className="tasks">
            {lesson.tasks.map((t, i) => {
              const ok = done.includes(t.id);
              return (
                <li key={t.id}>
                  <button className={'task' + (ok ? ' done' : '') + (t.id === active ? ' cur' : '')} onClick={() => { setActive(t.id); setShowHint(false); setTab('lab'); }}>
                    <span className="tick">{ok ? <Icon name="check" size={14} stroke={3} /> : i + 1}</span>
                    <span><Inline text={t.title} /></span>
                  </button>
                </li>
              );
            })}
          </ol>
        </article>

        <section className="lab-col">
          <div className="cur-task">
            <div className="ct-row">
              <span className="ct-n">Görev {ai + 1}/{lesson.tasks.length}{done.includes(activeTask.id) ? ' · tamam' : ''}</span>
              <div className="ct-nav">
                <button className="icon-btn sm" disabled={ai === 0} onClick={() => { setActive(lesson.tasks[ai - 1].id); setShowHint(false); }} aria-label="Önceki görev">‹</button>
                <button className="icon-btn sm" disabled={ai === lesson.tasks.length - 1} onClick={() => { setActive(lesson.tasks[ai + 1].id); setShowHint(false); }} aria-label="Sonraki görev">›</button>
              </div>
            </div>
            <p className="ct-title"><Inline text={activeTask.title} /></p>
            {activeTask.hint && (showHint ? <p className="hint"><Inline text={activeTask.hint} /></p> : <button className="link" onClick={() => setShowHint(true)}>İpucu göster</button>)}
          </div>
          {Lab
            ? <Suspense fallback={<LabLoading />}><Lab key={key} lesson={lesson} activeTask={activeTask} onState={onState} onPass={onPass} onNext={complete ? null : goNextTask} /></Suspense>
            : <ReadingLab lesson={lesson} onPass={onPass} done={complete} />}
          {complete && (
            <div className="finish">
              <div>
                <strong>Konu tamamlandı</strong>
                <p>{nextIndex == null ? 'Bu dersin tüm konularını bitirdin.' : nextOpen ? 'Sıradaki konuya geçebilirsin.' : `Sıradaki konular Premium'da. LANSMAN koduyla dönemlik paket ${tl(799)}.`}</p>
              </div>
              <button className="btn primary" onClick={goNext}>{nextIndex == null ? 'Derse dön' : nextOpen ? 'Sonraki konu' : 'Paketleri gör'} <Icon name="arrow" size={16} /></button>
            </div>
          )}
        </section>
      </div>
      {flash && <div className="flash" role="status"><Icon name="check" size={16} stroke={3} /> {flash}</div>}
    </div>
  );
}
