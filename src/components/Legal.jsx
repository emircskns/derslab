import { BRAND } from '../config.js';
import { Icon } from './common.jsx';

const UPDATED = '29 Kasım 2026';

function LegalPage({ title, intro, sections, openCookies }) {
  return (
    <div className="page narrow legal">
      <header className="page-head">
        <p className="crumbs"><a href="/">Ana Sayfa</a> <Icon name="right" size={14} /> {title}</p>
        <h1>{title}</h1>
        <p className="muted">Son güncelleme: {UPDATED}</p>
        {intro && <p className="lead">{intro}</p>}
      </header>
      <nav className="toc card" aria-label="İçindekiler">
        <strong>İçindekiler</strong>
        <ol>{sections.map((s, i) => <li key={s.h}><a href={`#b${i + 1}`}>{s.h}</a></li>)}</ol>
      </nav>
      <article className="prose">
        {sections.map((s, i) => (
          <section key={s.h} id={`b${i + 1}`}>
            <h2>{i + 1}. {s.h}</h2>
            {s.p.map((x, j) => (Array.isArray(x) ? <ul key={j}>{x.map((li) => <li key={li}>{li}</li>)}</ul> : <p key={j}>{x}</p>))}
          </section>
        ))}
        {openCookies && <p><button className="btn soft" onClick={openCookies}>Çerez tercihlerimi değiştir</button></p>}
      </article>
    </div>
  );
}

export function Privacy({ openCookies }) {
  return (
    <LegalPage
      title="Gizlilik Politikası ve KVKK Aydınlatma Metni"
      intro="Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında, DersLab'ı kullanırken kişisel verilerinin nasıl işlendiğini açıklar."
      openCookies={openCookies}
      sections={[
        { h: 'Veri sorumlusu', p: [`Kişisel verileriniz, veri sorumlusu sıfatıyla DersLab tarafından işlenir. Ticari unvan ve adres bilgileri şirket kuruluşu tamamlandığında bu metne eklenecektir. İletişim: ${BRAND.email}`] },
        { h: 'İşlenen kişisel veriler', p: [[
          'Kimlik bilgisi: ad ve soyad.',
          'İletişim bilgisi: e-posta adresi.',
          'Eğitim bilgisi: bölüm ve sınıf.',
          'Kullanım bilgisi: ders ilerlemesi, tamamlanan görevler, günlük seri, topluluk gönderileri ve yanıtları.',
          'İşlem güvenliği bilgisi: giriş denemeleri, oturum bilgisi, şifrenin geri döndürülemez özeti (şifrenin kendisi saklanmaz).',
          'Müşteri işlem bilgisi: satın alınan paket, kupon ve davet kodu kullanımı.',
          'Analitik bilgiler: yalnızca izin vermeniz halinde, ziyaret edilen sayfalar ve cihaz/tarayıcı bilgisi.',
        ]] },
        { h: 'İşleme amaçları', p: [[
          'Üyelik hesabının oluşturulması ve yönetilmesi,',
          'Ders içeriklerinin bölümünüze göre sunulması ve ilerlemenizin kaydedilmesi,',
          'Ücretli paketlerin satışı, faturalandırma ve kupon/davet uygulamalarının yürütülmesi,',
          'Topluluk özelliğinin işletilmesi ve kuralların uygulanması,',
          'Bilgi güvenliğinin sağlanması, kötüye kullanım ve spam girişimlerinin önlenmesi,',
          'İzniniz olması halinde, hizmetin iyileştirilmesi için kullanım istatistiklerinin incelenmesi.',
        ]] },
        { h: 'Hukuki sebepler', p: ['Verileriniz KVKK md. 5/2-c (sözleşmenin kurulması ve ifası), md. 5/2-ç (hukuki yükümlülük), md. 5/2-f (meşru menfaat) ve analitik çerezler ile pazarlama iletişimleri için md. 5/1 (açık rıza) hukuki sebeplerine dayanılarak işlenir.'] },
        { h: 'Toplama yöntemi', p: ['Veriler; kayıt formu, profil ayarları, ders ortamlarındaki etkileşimleriniz, topluluk gönderileriniz ve izin verdiğiniz çerezler aracılığıyla elektronik ortamda otomatik ve kısmen otomatik yollarla toplanır.'] },
        { h: 'Aktarım', p: ['Verileriniz satılmaz ve reklam amacıyla üçüncü kişilerle paylaşılmaz. Hizmetin çalışması için barındırma, veritabanı, ödeme ve (izin verirseniz) analitik hizmeti sağlayıcılarına aktarılabilir. Bu sağlayıcıların sunucuları yurt dışında bulunabileceğinden, yurt dışına aktarım KVKK md. 9 kapsamındaki şartlara uygun olarak yapılır.', 'Hesap, ilerleme ve topluluk verileri Supabase altyapısında (PostgreSQL), şifreli bağlantı ve satır düzeyinde erişim kurallarıyla saklanır. Şifreniz geri döndürülemez biçimde (hash) tutulur. Hesabınızı ve tüm verilerinizi Profil > Hesap ayarları bölümünden dilediğiniz zaman kalıcı olarak silebilirsiniz.'] },
        { h: 'Saklama süresi', p: ['Hesabınız açık olduğu sürece verileriniz saklanır. Hesabınızı sildiğinizde verileriniz, yasal saklama yükümlülükleri (örneğin fatura kayıtları için vergi mevzuatı) saklı kalmak kaydıyla silinir veya anonim hale getirilir.'] },
        { h: 'Güvenlik', p: ['Bağlantılar HTTPS ile şifrelenir, şifreler geri döndürülemez biçimde özetlenir, giriş denemeleri sınırlandırılır ve verilere yalnızca yetkili ekip üyeleri erişebilir.'] },
        { h: 'Haklarınız (KVKK md. 11)', p: [[
          'Kişisel verilerinizin işlenip işlenmediğini öğrenme ve bilgi talep etme,',
          'İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,',
          'Aktarıldığı üçüncü kişileri bilme,',
          'Eksik veya yanlış işlenmişse düzeltilmesini, şartları oluşmuşsa silinmesini isteme,',
          'Otomatik sistemlerle analiz sonucu aleyhinize bir sonuç çıkmasına itiraz etme,',
          'Kanuna aykırı işleme nedeniyle zarara uğramanız halinde zararın giderilmesini talep etme.',
        ], `Başvurularınızı ${BRAND.email} adresine iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.`] },
        { h: 'Değişiklikler', p: ['Bu metin güncellenebilir. Önemli değişikliklerde sitede bildirim yapılır. Güncel metin her zaman bu sayfadadır.'] },
      ]}
    />
  );
}

export function Terms() {
  return (
    <LegalPage
      title="Kullanım Koşulları"
      intro="DersLab'ı kullanarak aşağıdaki koşulları kabul etmiş olursunuz. Lütfen dikkatlice okuyun."
      sections={[
        { h: 'Hizmetin tanımı', p: ['DersLab, üniversite dersleri için konu anlatımları ve tarayıcıda çalışan uygulama ortamları sunan bir çevrimiçi çalışma platformudur. DersLab bir üniversitenin resmi hizmeti değildir; içerikler ders müfredatları esas alınarak bağımsız olarak hazırlanır.'] },
        { h: 'Hesap', p: [[
          'Kayıt sırasında doğru bilgi vermeniz ve hesabınızın güvenliğini korumanız gerekir.',
          'Hesaplar kişiseldir; başkalarıyla paylaşılamaz veya devredilemez.',
          '18 yaşından küçük kullanıcılar hizmeti veli veya vasilerinin onayıyla kullanabilir.',
          'Kurallara aykırı kullanımda hesap askıya alınabilir veya kapatılabilir.',
        ]] },
        { h: 'Ücretli paketler', p: [[
          'Kayıt ve her dersin ilk konusu ücretsizdir. Diğer içerikler ücretli paketlerle sunulur.',
          'Aylık paket her ay yenilenir; yenilemeyi istediğiniz zaman kapatabilirsiniz. Dönemlik ve yıllık paketler tek seferlik ödemedir ve süre sonunda kendiliğinden sona erer.',
          'Fiyatlar Türk Lirası cinsindendir ve KDV dahildir. Fiyat değişiklikleri mevcut paket süresini etkilemez.',
          'Satın alma öncesinde Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi ayrıca onayınıza sunulur.',
        ]] },
        { h: 'Cayma hakkı', p: ['Mesafeli Sözleşmeler Yönetmeliği uyarınca, elektronik ortamda anında ifa edilen dijital içeriklerde, ifaya onayınızla başlanması halinde cayma hakkı kullanılamaz. Satın alma sırasında bu konuda ayrıca bilgilendirilir ve onayınız alınır. Teknik bir sorun nedeniyle hizmetten yararlanamamanız halinde bizimle iletişime geçebilirsiniz.'] },
        { h: 'Kupon ve davet kodları', p: ['Kupon ve davet kodları belirtilen süre ve koşullarla geçerlidir, nakde çevrilemez ve birleştirilemez. Kötüye kullanım tespit edilirse sağlanan avantajlar geri alınabilir.'] },
        { h: 'Topluluk kuralları', p: [[
          'Saygılı olun; hakaret, taciz, nefret söylemi ve kişisel bilgi paylaşımı yasaktır.',
          'Sınav sırasında soru veya cevap paylaşmak ve akademik dürüstlüğü ihlal eden içerik yasaktır.',
          'Telif hakkıyla korunan materyalleri (ders kitapları, hocaların sunumları vb.) izinsiz paylaşmayın.',
          'Reklam, spam ve zararlı bağlantı paylaşımı yasaktır.',
          'Kurallara aykırı içerikler bildirim yapılmadan kaldırılabilir.',
        ]] },
        { h: 'Fikri mülkiyet', p: ['Platformdaki konu anlatımları, görevler, uygulama ortamları, logo ve tasarımlar DersLab\'a aittir. Kişisel çalışma amacı dışında kopyalanamaz, çoğaltılamaz veya ticari amaçla kullanılamaz. Paylaştığınız topluluk içeriklerinin sorumluluğu size aittir.'] },
        { h: 'Sorumluluğun sınırı', p: ['İçerikler sınavlara hazırlıkta yardımcı olmak amacıyla hazırlanır; belirli bir not veya başarı garantisi verilmez. Hizmet "olduğu gibi" sunulur; kesintisiz veya hatasız çalışacağı garanti edilmez.'] },
        { h: 'Değişiklikler ve fesih', p: ['Bu koşullar güncellenebilir; önemli değişiklikler sitede duyurulur. Hesabınızı dilediğiniz zaman kapatabilirsiniz.'] },
        { h: 'Uygulanacak hukuk', p: [`Bu koşullar Türkiye Cumhuriyeti hukukuna tabidir. Uyuşmazlıklarda tüketici hakem heyetleri ve İstanbul mahkemeleri yetkilidir. İletişim: ${BRAND.email}`] },
      ]}
    />
  );
}

export function Cookies({ openCookies }) {
  return (
    <LegalPage
      title="Çerez Politikası"
      intro="DersLab, sitenin çalışması için gerekli olan ve izin vermeniz halinde kullanımı ölçen çerezler ile benzeri tarayıcı depolama teknolojilerini kullanır."
      openCookies={openCookies}
      sections={[
        { h: 'Çerez nedir?', p: ['Çerezler ve tarayıcı deposu (localStorage), ziyaret ettiğiniz sitenin tarayıcınıza kaydettiği küçük veri parçalarıdır. Oturumunuzu açık tutmak, tercihlerinizi hatırlamak veya kullanımı ölçmek için kullanılır.'] },
        { h: 'Zorunlu çerezler', p: ['Bunlar olmadan site çalışmaz ve kapatılamaz.', [
          'Oturum ve hesap bilgisi (giriş durumunuz),',
          'Ders ilerlemeniz ve günlük seriniz,',
          'Çerez tercihiniz ve menü ayarları,',
          'Güvenlik: hatalı giriş denemesi sayacı ve spam koruması.',
        ]] },
        { h: 'Analitik çerezler (izne bağlı)', p: ['Sadece "Kabul et" demeniz halinde etkinleşir. Hangi sayfaların ziyaret edildiğini ve hangi özelliklerin kullanıldığını anonim olarak ölçer. Google Analytics kullanılması halinde IP adresi anonimleştirilir.'] },
        { h: 'Pazarlama çerezleri', p: ['DersLab şu an pazarlama veya reklam çerezi kullanmamaktadır.'] },
        { h: 'Tercihlerinizi yönetme', p: ['Tercihlerinizi istediğiniz zaman sayfanın altındaki "Çerez tercihleri" bağlantısından değiştirebilirsiniz. Ayrıca tarayıcınızın ayarlarından çerezleri silebilir veya engelleyebilirsiniz; zorunlu çerezleri engellerseniz sitenin bazı bölümleri çalışmayabilir.'] },
      ]}
    />
  );
}
