import { Icon } from './common.jsx';

export default function NotFound({ go }) {
  return (
    <div className="page nf">
      <div className="nf-art" aria-hidden="true">
        <span>4</span>
        <svg viewBox="0 0 64 64" width="96" height="96"><path d="M20.9 34 H43.1 L53.6 51.3 Q56 56 50.6 56 H13.4 Q8 56 10.4 51.3 Z" fill="#FFC56B" /><path d="M22 8 H42 M27 8 V24 L10.4 51.3 Q8 56 13.4 56 H50.6 Q56 56 53.6 51.3 L37 24 V8" fill="none" stroke="#2c58dc" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="26" cy="45" r="2.5" fill="#1b2333" /><circle cx="38" cy="45" r="2.5" fill="#1b2333" /></svg>
        <span>4</span>
      </div>
      <h1>Bu sayfa laboratuvarda kayboldu</h1>
      <p className="lead">Aradığın sayfa taşınmış ya da hiç var olmamış olabilir. Adresi kontrol et veya aşağıdan devam et.</p>
      <div className="cta center">
        <button className="btn primary lg" onClick={() => go('')}><Icon name="home" size={18} /> Ana sayfaya dön</button>
        <button className="btn soft lg" onClick={() => go('bolumler')}>Bölümlere göz at</button>
      </div>
    </div>
  );
}
