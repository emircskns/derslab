import { useState } from 'react';
import { getConsent, setConsent } from '../analytics.js';
import { Icon, Modal } from './common.jsx';

export default function CookieBanner({ prefsOpen, setPrefsOpen }) {
  const [consent, setC] = useState(getConsent);
  const [analytics, setAnalytics] = useState(() => getConsent()?.analytics ?? false);
  const decide = (a) => { setC(setConsent(a)); setPrefsOpen(false); };

  return (
    <>
      {!consent && !prefsOpen && (
        <div className="cookie" role="region" aria-label="Çerez bildirimi">
          <div className="ck-txt">
            <span className="ck-icon"><Icon name="shield" size={20} /></span>
            <p>Siteyi çalıştırmak için zorunlu çerezler kullanıyoruz. İzin verirsen, siteyi geliştirmek için anonim kullanım istatistikleri de toplarız. <a href="/cerez-politikasi">Çerez Politikası</a></p>
          </div>
          <div className="ck-btns">
            <button className="btn soft" onClick={() => decide(false)}>Sadece zorunlu</button>
            <button className="btn soft" onClick={() => setPrefsOpen(true)}>Tercihler</button>
            <button className="btn primary" onClick={() => decide(true)}>Kabul et</button>
          </div>
        </div>
      )}
      <Modal open={prefsOpen} onClose={() => setPrefsOpen(false)} label="Çerez tercihleri">
        <div className="ck-prefs">
          <h2>Çerez tercihleri</h2>
          <div className="ck-row">
            <div><strong>Zorunlu</strong><p>Oturum, ilerleme, tercihler ve güvenlik. Kapatılamaz.</p></div>
            <span className="tag ok">Her zaman açık</span>
          </div>
          <div className="ck-row">
            <div><strong>Analitik</strong><p>Hangi sayfaların kullanıldığını anonim olarak ölçer.</p></div>
            <label className="toggle"><input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} aria-label="Analitik çerezler" /><span /></label>
          </div>
          <div className="am-actions">
            <button className="btn soft grow" onClick={() => decide(false)}>Sadece zorunlu</button>
            <button className="btn primary grow" onClick={() => decide(analytics)}>Seçimi kaydet</button>
          </div>
          <p className="am-note"><a href="/cerez-politikasi">Çerez Politikası</a> · <a href="/gizlilik">Gizlilik Politikası</a></p>
        </div>
      </Modal>
    </>
  );
}
