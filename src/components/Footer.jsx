import { BRAND, SOCIAL } from '../config.js';
import { LogoMark, Wordmark, SocialLinks } from './common.jsx';

export default function Footer({ demo, setDemo }) {
  return (
    <footer className="foot">
      <div className="foot-top">
        <div className="foot-brand">
          <div className="brand"><LogoMark size={34} /><Wordmark size={20} /></div>
          <p>Üniversite dersleri için uygulamalı çalışma platformu.</p>
          <SocialLinks items={SOCIAL} />
        </div>
        <div className="foot-cols">
          <div><h4>Platform</h4><a href="#bolumler">Bölümler</a><a href="#topluluk">Topluluk</a><a href="#ozellikler">Özellikler</a></div>
          <div><h4>Üyelik</h4><a href="#paketler">Paketler</a><a href="#kayit">Kayıt ol</a><a href="#giris">Giriş yap</a></div>
          <div><h4>Destek</h4><a href="#hakkinda">Hakkında</a><a href="#sss">S.S.S.</a><span className="muted">{BRAND.email}</span></div>
        </div>
      </div>
      <div className="foot-bot">
        <span>© 2026 {BRAND.name}. Önizleme sürümü.</span>
        <label className="switch"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Ekip önizlemesi</label>
      </div>
    </footer>
  );
}
