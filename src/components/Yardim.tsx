import { useState, type ReactNode } from 'react';
import { Pencere } from './Pencere';
import { git } from '../lib/rota';
import { ANDROID } from '../lib/yerel';

export type YardimKonusu = 'bugun' | 'hafta' | 'ogrenciler' | 'ogrenci' | 'odemeler' | 'kocluk' | 'ayarlar' | 'yeniOgrenci';

const ICERIK: Record<YardimKonusu, { baslik: string; maddeler: ReactNode[] }> = {
  bugun: {
    baslik: 'Bugün sayfası',
    maddeler: [
      'Bugünkü dersleriniz saat sırasıyla burada. Sarı ile işaretli olan sıradaki dersiniz.',
      <>Ders bittiğinde yeşil <strong>Yapıldı</strong> düğmesine dokunun. Unutursanız sorun değil: gün bitince işaretlenmemiş dersler kendiliğinden "yapıldı" sayılır.</>,
      <>Ders iptal olduysa, öğrenci gelmediyse ya da dersi başka güne aldıysanız <strong>İptal / ertele</strong> düğmesine dokunun ve nedenini seçin. Yalnızca o günün dersi iptal olur.</>,
      <>Mavi çizgili kutuda <strong>geçen derste</strong> ne işlediğiniz ve verdiğiniz ödev yazar. Öğrenci ödevini yapmış mı, oradan işaretleyin.</>,
      'Öğrencinin adına dokunursanız konu ve ödev yazabilir, veliye WhatsApp mesajı gönderebilirsiniz.',
      <>Yanlış bir şeye dokunduysanız altta çıkan <strong>Geri al</strong> düğmesine basın.</>,
    ],
  },
  hafta: {
    baslik: 'Program sayfası',
    maddeler: [
      'Bu haftanın bütün dersleri tek tabloda: solda gün, sağda o günün dersleri. Bugün sarı renkle işaretli.',
      <>Önceki ya da sonraki haftaya geçmek için üstteki <strong>Önceki hafta</strong> ve <strong>Sonraki hafta</strong> düğmelerini kullanın.</>,
      <>Bir dersi iptal etmek ya da başka güne almak için derse, sonra <strong>Dersi iptal et / ertele</strong> düğmesine dokunun. Sonraki haftalar değişmez.</>,
      <><strong>Ek ders ekle</strong> ile programda olmayan tek seferlik ders ekleyebilirsiniz.</>,
      <><strong>Tatil ekle</strong> ile bayram ya da izin günlerindeki tüm dersleri tek seferde iptal edebilirsiniz.</>,
      <><strong>Boş saatlerim</strong> yeni bir öğrenciye hangi saatlerin uygun olduğunu gösterir; WhatsApp ile gönderebilirsiniz.</>,
    ],
  },
  ogrenciler: {
    baslik: 'Öğrenciler sayfası',
    maddeler: [
      'Bütün öğrencileriniz burada. Bir öğrenciye dokunursanız bilgilerini, ders saatlerini ve ödemelerini görürsünüz.',
      <>Yeni öğrenci için en alttaki <strong>Yeni öğrenci ekle</strong> düğmesine dokunun. Adım adım soracağım.</>,
      <>Dersi tamamen bırakan öğrencinin sayfasında en alttaki <strong>Bu öğrenciyle çalışmayı bitir</strong> düğmesine dokunun.</>,
      'Bırakan öğrenciler silinmez, "Ayrılan öğrenciler" bölümüne taşınır. Böylece eski ödemeleri kaybolmaz.',
    ],
  },
  ogrenci: {
    baslik: 'Öğrenci sayfası',
    maddeler: [
      'Velisini aramak ya da WhatsApp ile yazmak için yeşil düğmeleri kullanın.',
      <>Ders günü ya da saati değiştiyse <strong>Ders saatleri</strong> bölümünde ilgili saate dokunun. Geçmiş dersler bozulmaz.</>,
      <><strong>Hesap dökümü</strong> bu öğrencinin hangi ay kaç ders yaptığını ve ne ödediğini gösterir.</>,
      <><strong>Aylık gelişim raporu</strong> işlenen konuları, ödevleri ve denemeleri veliye PDF olarak gönderir.</>,
      <>Bilgileri değiştirmek için <strong>Bilgileri düzenle</strong> düğmesine dokunun.</>,
      <>Öğrenci dersi tamamen bıraktıysa en alttaki <strong>Bu öğrenciyle çalışmayı bitir</strong> düğmesine dokunun. Geçmişi ve borcu silinmez.</>,
    ],
  },
  yeniOgrenci: {
    baslik: 'Yeni öğrenci eklerken',
    maddeler: [
      'Her adımda bir şey soruyorum. Bilmediğiniz yerleri boş bırakıp sonra doldurabilirsiniz.',
      <><strong>İleri</strong> ile sonraki adıma, <strong>Geri</strong> ile önceki adıma geçersiniz.</>,
      'Ders saatlerini bir kere girmeniz yeterli; her hafta kendiliğinden tekrar eder.',
      'Haftada birden fazla ders yapıyorsanız günlerin hepsine dokunun. Saati farklı olan günü ayrıca ekleyin.',
    ],
  },
  odemeler: {
    baslik: 'Ödemeler sayfası',
    maddeler: [
      <>Bir veli ödeme yaptığında büyük <strong>Ödeme aldım</strong> düğmesine dokunun, öğrenciyi seçin, tutarı yazın.</>,
      'Kırmızı yazılan öğrencilerin borcu var. Yeşil olanların hesabı tamam.',
      'Borç; yapılan derslere, aylık ücrete ya da pakete göre kendiliğinden hesaplanır.',
      <>Bir öğrenciye dokunursanız hesap dökümünü görür, veliye nazik bir <strong>ödeme hatırlatması</strong> gönderebilirsiniz.</>,
      <><strong>Aylık rapor</strong> her ay kaç ders yaptığınızı ve ne kadar kazandığınızı gösterir.</>,
    ],
  },
  kocluk: {
    baslik: 'Koçluk sayfası',
    maddeler: [
      'Koçluk yaptığınız öğrenciler burada. Son deneme netleri ve haftalık görevleri tek bakışta görünür.',
      <>Öğrenciye dokunun: <strong>Denemeler</strong>, <strong>Haftalık görevler</strong>, <strong>Konular</strong> ve <strong>Görüşmeler</strong> bölümleri açılır.</>,
      'Deneme sonucu girerken doğru ve yanlış sayılarını yazmanız yeterli; neti ben hesaplarım (4 yanlış 1 doğruyu götürür).',
      <>Deneme eklerken <strong>Yanlış yapılan konuları seç</strong> derseniz en çok zorlandığı konular listelenir; tek dokunuşla haftalık göreve eklersiniz.</>,
      <><strong>Veliye haftalık rapor</strong> düğmesi, deneme ve görev özetini WhatsApp mesajı olarak hazırlar.</>,
      'Bir öğrenciyi koçluğa eklemek için öğrencinin sayfasında "Bilgileri düzenle" → "Koçluk" bölümünü açın.',
    ],
  },
  ayarlar: {
    baslik: 'Ayarlar',
    maddeler: [
      ...(ANDROID ? [<><strong>Ders hatırlatmaları</strong> bölümünde her dersten ne kadar önce haber verileceğini seçersiniz. İstemezseniz kapatabilirsiniz.</>] : []),
      <><strong>Yazı boyutu</strong> ile bütün yazıları büyütebilirsiniz.</>,
      <><strong>Yedek al</strong> bütün bilgilerinizi tek bir dosyaya koyar. Bu dosyayı kendinize WhatsApp ile ya da e-postayla gönderin. Telefonunuz kaybolursa bu dosyayla her şeyi geri yüklersiniz.</>,
      ANDROID
        ? <><strong>Derslerimi telefon takvimine ekle</strong> derslerinizi telefonunuzun takviminde de gösterir.</>
        : <><strong>Telefon takvimine ekle</strong> derslerinizi telefonunuzun takvimine ekler; takvim her dersten önce size hatırlatır.</>,
    ],
  },
};

export function useYardim(konu: YardimKonusu): { ac: () => void; pencere: ReactNode } {
  const [acik, setAcik] = useState(false);
  const icerik = ICERIK[konu];
  return {
    ac: () => setAcik(true),
    pencere: (
      <Pencere acik={acik} onKapat={() => setAcik(false)} baslik={icerik.baslik} kapatYazisi="Anladım">
        <ul style={{ paddingLeft: '1.25rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {icerik.maddeler.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
        <div className="dugme-yigini" style={{ marginTop: '1.5rem' }}>
          <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => setAcik(false)}>
            Anladım
          </button>
          {/* Öğrenci eklerken başka sayfaya geçmek yazılanları silerdi */}
          {konu !== 'yeniOgrenci' && (
            <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => git('/yardim')}>
              Bütün sorular ve cevaplar
            </button>
          )}
        </div>
      </Pencere>
    ),
  };
}
