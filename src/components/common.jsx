import { marked } from 'marked';
import { lessonAccess } from '../config.js';

marked.setOptions({ gfm: true, breaks: false });

export function Markdown({ text }) {
  return <div className="md" dangerouslySetInnerHTML={{ __html: marked.parse(text) }} />;
}

// `kod` → <code>
export function Inline({ text }) {
  const parts = text.split(/(`[^`]+`)/g);
  return <>{parts.map((p, i) => (p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p))}</>;
}

export const lessonKey = (course, lesson) => `${course.id}/${lesson.id}`;

export function doneCount(progress, course, lesson) {
  return (progress[lessonKey(course, lesson)] || []).length;
}

export function canOpen(index, { user, premium, demo }) {
  const a = lessonAccess(index);
  return demo || premium || a === 'free' || (a === 'signup' && !!user);
}

export function AccessTag({ index, user, premium, demo }) {
  const a = lessonAccess(index);
  if (canOpen(index, { user, premium, demo })) return a === 'free' ? <span className="tag free">Ücretsiz</span> : null;
  return a === 'signup' ? <span className="tag">Kayıtla ücretsiz</span> : <span className="tag lock">Premium</span>;
}

export const LAB_ICON = {
  terminal: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><rect x="2" y="4" width="20" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M6 10l3 2-3 2M11 15h5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /></svg>
  ),
  c: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  sql: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><ellipse cx="12" cy="6" rx="7" ry="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  circuit: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d="M3 12h4l2-4 3 8 2-4h7" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
};
