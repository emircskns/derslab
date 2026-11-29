import { BRAND, SOCIAL } from '../config.js';
import { LogoMark, Wordmark, SocialLinks } from './common.jsx';

export default function Footer({ demo, setDemo, openCookies, socials, isAdmin }) {
  return (
    <footer className="foot">
      <div className="foot-top">
        <div className="foot-brand">
          <div className="brand"><LogoMark size={34} /><Wordmark size={20} /></div>
          <p>Üniversite dersleri için uygulamalı çalışma platformu.</p>
          <SocialLinks items={SOCIAL} overrides={socials} />
        </div>
        <div className="foot-cols">
          <div><p className="foot-h">Platform</p><a href="/bolumler">Bölümler</a><a href="/topluluk">Topluluk</a><a href="/ozellikler">Özellikler</a></div>
          <div><p className="foot-h">Üyelik</p><a href="/paketler">Paketler</a><a href="/kayit">Kayıt ol</a><a href="/giris">Giriş yap</a></div>
          <div><p className="foot-h">Destek</p><a href="/hakkinda">Hakkında</a><a href="/sss">S.S.S.</a><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a></div>
          <div><p className="foot-h">Yasal</p><a href="/gizlilik">Gizlilik ve KVKK</a><a href="/kullanim-kosullari">Kullanım Koşulları</a><a href="/cerez-politikasi">Çerez Politikası</a><button className="foot-link" onClick={openCookies}>Çerez tercihleri</button></div>
        </div>
      </div>
      <div className="foot-bot">
        <span>© 2026 {BRAND.name}. Tüm hakları saklıdır.</span>
        {isAdmin && <label className="switch"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} /> Ekip önizlemesi</label>}
      </div>
    </footer>
  );
}
