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

export function LogoMark({ size = 32, accent = '#C8F03C', ink = '#14161F', paper = '#FFFFFF', tile = true, line }) {
  const mark = (
    <svg width={tile ? size * 0.72 : size} height={tile ? size * 0.72 : size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M20.9 34 H43.1 L53.6 51.3 Q56 56 50.6 56 H13.4 Q8 56 10.4 51.3 Z" fill={accent} />
      <path d="M22 8 H42 M27 8 V24 L10.4 51.3 Q8 56 13.4 56 H50.6 Q56 56 53.6 51.3 L37 24 V8" fill="none" stroke={line || (tile ? paper : ink)} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.5 40 L26 45 L20.5 50" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30.5 50 H39" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
  if (!tile) return mark;
  return <span className="logo-tile" style={{ width: size, height: size, borderRadius: size * 0.28, background: ink }}>{mark}</span>;
}

export function Wordmark({ size = 22 }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      Ders<span className="wm-lab">Lab</span>
    </span>
  );
}

const PATHS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16M8 7h7',
  users: 'M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 19v-1a4 4 0 00-3-3.9M15.5 3.2a3.5 3.5 0 010 6.6',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  tag: 'M3 12V4a1 1 0 011-1h8l9 9-9 9zM8 8h.01',
  info: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 16v-5M12 8h.01',
  help: 'M12 22a10 10 0 100-20 10 10 0 000 20zM9.1 9a3 3 0 015.8 1c0 2-3 2.5-3 4.5M12 17.5h.01',
  user: 'M20 21v-1a5 5 0 00-5-5H9a5 5 0 00-5 5v1M12 11a4 4 0 100-8 4 4 0 000 8z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  x: 'M6 6l12 12M18 6L6 18',
  flame: 'M12 22c4 0 7-3 7-7 0-3-2-5.5-3.5-7-.3 2-1.5 3-2.5 3 0-3-1-6-4-8 0 4-4 6.5-4 12 0 4 3 7 7 7z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  reply: 'M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z',
  code: 'M9 7l-5 5 5 5M15 7l5 5-5 5',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  ruler: 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
  brain: 'M9 3a3 3 0 00-3 3 3 3 0 00-3 3c0 1.3.8 2.4 2 2.8A3 3 0 006 16a3 3 0 003 3V3zM15 3a3 3 0 013 3 3 3 0 013 3c0 1.3-.8 2.4-2 2.8A3 3 0 0118 16a3 3 0 01-3 3V3z',
  scale: 'M12 3v18M5 21h14M6 7h12M6 7l-3 7a3 3 0 006 0zM18 7l-3 7a3 3 0 006 0z',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 018 0v4',
  check: 'M5 12l5 5L20 7',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  logout: 'M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3',
  terminal: 'M4 4h16v16H4zM8 9l3 3-3 3M13 15h3',
  db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  wave: 'M3 12h4l2-5 4 10 2-5h6',
  gift: 'M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7c-2-4-6-3-6 0M12 7c2-4 6-3 6 0',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5',
};

export function Icon({ name, size = 20, stroke = 1.8, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] || PATHS.info} />
    </svg>
  );
}

export const LAB_ICON = { terminal: 'terminal', c: 'code', sql: 'db', circuit: 'wave' };

export function Avatar({ user, size = 40 }) {
  const initials = (user?.name || '?').split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
  return <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: user?.color || '#C8F03C' }} aria-hidden="true">{initials}</span>;
}

export const lessonKey = (course, lesson) => `${course.id}/${lesson.id}`;

export function doneCount(progress, course, lesson) {
  return (progress[lessonKey(course, lesson)] || []).length;
}

export function courseStats(progress, course) {
  const total = course.lessons.reduce((s, l) => s + l.tasks.length, 0);
  const done = course.lessons.reduce((s, l) => s + doneCount(progress, course, l), 0);
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

export function canOpen(index, { user, premium, demo }) {
  if (!user) return false;
  if (demo || premium) return true;
  return lessonAccess(index) === 'free';
}

export function AccessTag({ index, user, premium, demo }) {
  if (canOpen(index, { user, premium, demo })) return lessonAccess(index) === 'free' && !premium ? <span className="tag ok">Ücretsiz</span> : null;
  if (!user) return lessonAccess(index) === 'free' ? <span className="tag">Kayıtla ücretsiz</span> : <span className="tag dark"><Icon name="lock" size={12} /> Premium</span>;
  return <span className="tag dark"><Icon name="lock" size={12} /> Premium</span>;
}

export function timeAgo(t) {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'şimdi';
  if (s < 3600) return Math.floor(s / 60) + ' dk';
  if (s < 86400) return Math.floor(s / 3600) + ' sa';
  return Math.floor(s / 86400) + ' g';
}
