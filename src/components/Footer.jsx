import { BRAND } from '../config.js';
import { LogoMark, Wordmark } from './common.jsx';

export default function Footer({ demo, setDemo }) {
  return (
    <footer className="foot">
      <div className="foot-top">
        <div className="foot-brand">
          <div className="brand"><LogoMark size={30} /><Wordmark size={20} /></div>
          <p>{BRAND.slogan} Üniversite dersleri için uygulamalı çalışma ortamları.</p>
          <p className="muted sm">İletişim: {BRAND.email}</p>
        </div>
        <div className="foot-cols">
          <div><h4>Platform</h4><a href="#dersler">Dersler</a><a href="#topluluk">Topluluk</a><a href="#ozellikler">Özellikler</a></div>
          <div><h4>Üyelik</h4><a href="#paketler">Paketler</a><a href="#kayit">Kayıt ol</a><a href="#giris">Giriş yap</a></div>
          <div><h4>Kurumsal</h4><a href="#hakkinda">Hakkında</a><a href="#sss">S.S.S.</a></div>
        </div>
      </div>
      <div className="foot-bot">
        <span>© 2026 {BRAND.name} · Önizleme sürümü: hesaplar ve ödemeler şimdilik sadece bu tarayıcıda çalışır.</span>
        <label className="switch"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Ekip önizlemesi: tüm konuları aç</label>
      </div>
    </footer>
  );
}
