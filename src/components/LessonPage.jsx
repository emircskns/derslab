import { useCallback, useEffect, useRef, useState } from 'react';
import { DEPARTMENTS } from '../content/catalog.js';
import { lessonAccess, PRICES } from '../config.js';
import { Markdown, Inline, lessonKey, canOpen } from './common.jsx';
import TerminalLab from '../labs/terminal/TerminalLab.jsx';
import CLab from '../labs/c/CLab.jsx';
import SqlLab from '../labs/sql/SqlLab.jsx';
import CircuitLab from '../labs/circuit/CircuitLab.jsx';

const LABS = { terminal: TerminalLab, c: CLab, sql: SqlLab, circuit: CircuitLab };

function Gate({ index, course, go, openAuth }) {
  const a = lessonAccess(index);
  return (
    <section className="band gate">
      <p className="crumbs"><a href={'#ders-' + course.id}>← {course.title}</a></p>
      <div className="gate-card">
        <span className="lock" aria-hidden>🔒</span>
        <h1>{course.lessons[index].title}</h1>
        {a === 'signup' ? (
          <>
            <p className="lead">Bu konu <strong>ücretsiz</strong>. Devam etmek için 30 saniyede kayıt ol.</p>
            <button className="btn primary lg" onClick={() => openAuth('Kayıt ol, bu konu hediye.')}>Ücretsiz kayıt ol</button>
          </>
        ) : (
          <>
            <p className="lead">Bu konu Premium'da. Tüm dersler ve tüm konular aylık {PRICES.monthly} TL, dönemlik {PRICES.semester} TL.</p>
            <button className="btn primary lg" onClick={() => go('fiyat')}>Premium'a geç</button>
          </>
        )}
      </div>
    </section>
  );
}

export default function LessonPage({ course, index, progress, setProgress, user, premium, demo, go, openAuth }) {
  const lesson = course.lessons[index];
  const key = lessonKey(course, lesson);
  const done = progress[key] || [];
  const [active, setActive] = useState(() => lesson.tasks.find((t) => !done.includes(t.id))?.id || lesson.tasks[0].id);
  const [tab, setTab] = useState('lab');
  const [showHint, setShowHint] = useState(false);
  const [flash, setFlash] = useState('');
  const doneRef = useRef(done);
  doneRef.current = done;
  const askedRef = useRef(false);

  const allowed = canOpen(index, { user, premium, demo });
  const dept = DEPARTMENTS.find((d) => d.id === course.dept);

  const markDone = useCallback((ids) => {
    const fresh = ids.filter((id) => !doneRef.current.includes(id));
    if (!fresh.length) return;
    const next = [...doneRef.current, ...fresh];
    doneRef.current = next;
    setProgress((p) => ({ ...p, [key]: next }));
    const t = lesson.tasks.find((x) => x.id === fresh[0]);
    setFlash(`✓ ${t.title.replace(/`/g, '')}`);
    // C'de editör içeriği değişeceği için otomatik geçme; kullanıcı "Sonraki görev"e basar
    const nextTask = lesson.tasks.find((x) => !next.includes(x.id));
    if (nextTask && course.lab !== 'c') { setActive(nextTask.id); setShowHint(false); }
  }, [key, lesson, setProgress, course.lab]);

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

  const complete = done.length === lesson.tasks.length;
  const nextIndex = index + 1 < course.lessons.length ? index + 1 : null;
  const nextOpen = nextIndex != null && canOpen(nextIndex, { user, premium, demo });

  // Pazarlama akışı: ücretsiz konu bitince kayıt penceresini bir kez kendiliğinden aç
  useEffect(() => {
    if (complete && !user && lessonAccess(index) === 'free' && !askedRef.current && !demo) {
      askedRef.current = true;
      const t = setTimeout(() => openAuth('Tebrikler, ilk konuyu bitirdin! Kayıt ol, sıradaki konu hediye.'), 900);
      return () => clearTimeout(t);
    }
  }, [complete]); // eslint-disable-line

  if (!allowed) return <Gate index={index} course={course} go={go} openAuth={openAuth} />;

  const Lab = LABS[course.lab];
  const activeTask = lesson.tasks.find((t) => t.id === active) || lesson.tasks[0];
  const ai = lesson.tasks.indexOf(activeTask);

  const goNext = () => {
    if (nextIndex == null) return go('ders-' + course.id);
    if (nextOpen) return go(`konu-${course.id}-${nextIndex + 1}`);
    if (lessonAccess(nextIndex) === 'signup') return openAuth('Kayıt ol, sıradaki konu hediye.');
    go('fiyat');
  };

  return (
    <div className="lesson">
      <div className="lesson-top band-tight">
        <p className="crumbs"><a href={'#bolum-' + dept.id}>{dept.short}</a> › <a href={'#ders-' + course.id}>{course.title}</a> › Konu {index + 1}</p>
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
                    <span className="tick">{ok ? '✓' : i + 1}</span>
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
              <span className="ct-n">Görev {ai + 1}/{lesson.tasks.length}{done.includes(activeTask.id) ? ' · tamam ✓' : ''}</span>
              <div className="ct-nav">
                <button className="ghost sm" disabled={ai === 0} onClick={() => { setActive(lesson.tasks[ai - 1].id); setShowHint(false); }} aria-label="Önceki görev">‹</button>
                <button className="ghost sm" disabled={ai === lesson.tasks.length - 1} onClick={() => { setActive(lesson.tasks[ai + 1].id); setShowHint(false); }} aria-label="Sonraki görev">›</button>
              </div>
            </div>
            <p className="ct-title"><Inline text={activeTask.title} /></p>
            {activeTask.hint && (
              showHint ? <p className="hint"><Inline text={activeTask.hint} /></p> : <button className="link" onClick={() => setShowHint(true)}>İpucu göster</button>
            )}
          </div>
          <Lab key={key} lesson={lesson} activeTask={activeTask} onState={onState} onPass={onPass} onNext={complete ? null : goNextTask} />
          {complete && (
            <div className="finish">
              <div>
                <strong>Konu tamamlandı! 🎉</strong>
                <p>{nextIndex == null ? 'Bu dersin tüm konularını bitirdin.' : nextOpen ? 'Sıradaki konuya geçebilirsin.' : lessonAccess(nextIndex) === 'signup' ? 'Sıradaki konu kayıt olanlara ücretsiz.' : 'Sıradaki konular Premium\'da. LANSMAN koduyla dönemlik 99 TL.'}</p>
              </div>
              <button className="btn primary" onClick={goNext}>
                {nextIndex == null ? 'Derse dön' : nextOpen ? 'Sonraki konu →' : lessonAccess(nextIndex) === 'signup' ? 'Ücretsiz kayıt ol' : 'Premium\'a geç'}
              </button>
            </div>
          )}
        </section>
      </div>
      {flash && <div className="flash" role="status">{flash}</div>}
    </div>
  );
}
