import { useRef, useState } from 'react';
import { CalendarDays, Check, RotateCcw, Share2, Trash2, TriangleAlert, Undo2, Upload } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { MetinAlani, Secimler, TarihAlani } from '../components/Alanlar';
import { onayIste, secimIste } from '../components/Onay';
import { useYardim } from '../components/Yardim';
import { AnaEkranaEkle } from '../components/AnaEkranaEkle';
import { bosVeri, islemler, ornekMi, islemOncesiYedek, otomatikYedekler, otomatikYedekOku, useDepo } from '../store/depo';
import { veriDogrula, goc } from '../store/goc';
import { ornekVeri } from '../store/ornekVeri';
import type { Veri, YaziBoyutu } from '../domain/types';
import { bugun, isoTarih, kisaTarih } from '../lib/tarih';
import { dosyaOku, dosyaPaylas } from '../lib/paylas';
import { git } from '../lib/rota';
import { UYGULAMA_ADI, YEDEK_DOSYA_ONEKI } from '../lib/uygulama';

/** Yedek dosyasını paylaşır ya da indirir. Kullanıcı vazgeçtiyse false döner. */
async function yedekAl(): Promise<boolean> {
  const v = useDepo.getState().veri;
  const sonuc = await dosyaPaylas({
    dosyaAdi: `${YEDEK_DOSYA_ONEKI}-${bugun()}.txt`,
    icerik: JSON.stringify(v),
    tur: 'text/plain',
    baslik: `${UYGULAMA_ADI} yedeği`,
    metin: `${UYGULAMA_ADI} yedeği (${kisaTarih(bugun())}). Bu dosyayı silmeyin; telefon değişirse bununla geri yüklenir.`,
  });
  if (sonuc === 'vazgecildi') return false;
  islemler.ayarlariSessizceYaz({ sonYedek: new Date().toISOString() });
  useDepo.getState().bildir(sonuc === 'paylasildi' ? 'Yedek gönderildi' : 'Yedek dosyası indirildi (İndirilenler klasörü)', 'basari');
  return true;
}

function ozet(v: Veri): string {
  return `${v.ogrenciler.length} öğrenci, ${v.odemeler.length} ödeme, ${v.denemeler.length} deneme`;
}

export function Ayarlar() {
  const veri = useDepo((s) => s.veri);
  const gecmis = useDepo((s) => s.gecmis);
  const geriAl = useDepo((s) => s.geriAl);
  const yardim = useYardim('ayarlar');
  const [ad, setAd] = useState(veri.ayarlar.ogretmenAdi);
  const dosyaRef = useRef<HTMLInputElement>(null);
  const [geriYuklemeHatasi, setGeriYuklemeHatasi] = useState<string | null>(null);
  const [yedeklerAcik, setYedeklerAcik] = useState(false);

  const geriYukle = async (dosya: File) => {
    setGeriYuklemeHatasi(null);
    try {
      const ham = JSON.parse(await dosyaOku(dosya));
      const hata = veriDogrula(ham);
      if (hata) return setGeriYuklemeHatasi(hata);
      const yeni = goc(ham);
      const evet = await onayIste({
        baslik: 'Yedek geri yüklensin mi?',
        metin: `Yedekte ${ozet(yeni)} var. Şu anki bilgilerin (${ozet(veri)}) yerine bunlar gelecek. Şu anki bilgilerin bir kopyası telefonda saklanacak.`,
        evet: 'Evet, geri yükle',
      });
      if (!evet) return;
      islemOncesiYedek(veri, '(geri yüklemeden önce)');
      islemler.tumVeriyiDegistir(yeni, 'Yedek geri yüklendi');
      git('/bugun', { degistir: true });
    } catch {
      setGeriYuklemeHatasi(`Dosya okunamadı. Lütfen "${YEDEK_DOSYA_ONEKI}" ile başlayan dosyayı seçin.`);
    }
  };

  const yedekler = yedeklerAcik ? otomatikYedekler() : [];
  const kendiOgrencileri = veri.ogrenciler.filter((o) => !ornekMi(o.id)).length;

  return (
    <>
      <Baslik baslik="Ayarlar" geriYolu="/bugun" onYardim={yardim.ac} />
      <main className="sayfa">
        <section className="bolum">
          <h2 style={{ marginBottom: '0.75rem' }}>Yazı boyutu</h2>
          <Secimler<YaziBoyutu>
            etiket="Yazı boyutu"
            etiketGizli
            secenekler={[
              { deger: 'normal', etiket: <span style={{ fontSize: 16 }}>Normal</span> },
              { deger: 'buyuk', etiket: <span style={{ fontSize: 19 }}>Büyük</span> },
              { deger: 'cokbuyuk', etiket: <span style={{ fontSize: 22 }}>Çok büyük</span> },
            ]}
            deger={veri.ayarlar.yaziBoyutu}
            onDegis={(v) => islemler.ayarlariGuncelle({ yaziBoyutu: v }, 'Yazı boyutu değiştirildi')}
            sutun="uclu"
          />
        </section>

        <section className="bolum">
          <h2 style={{ marginBottom: '0.75rem' }}>Adınız</h2>
          <div className="form" style={{ marginTop: 0 }}>
            <MetinAlani
              etiket="Mesajların altına yazılacak ad"
              ipucu="Ör. Hatice Öğretmen ya da Hatice Yılmaz"
              deger={ad}
              onDegis={setAd}
            />
            {ad !== veri.ayarlar.ogretmenAdi && (
              <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => { setAd(ad.trim()); islemler.ayarlariGuncelle({ ogretmenAdi: ad.trim() }, 'Adınız kaydedildi'); }}>
                <Check aria-hidden /> Adımı kaydet
              </button>
            )}
          </div>
        </section>

        <section className="bolum" id="yedek">
          <h2 style={{ marginBottom: '0.5rem' }}>Yedekleme</h2>
          <p>Bilgileriniz yalnızca bu telefonda saklanır. Telefon bozulur ya da değişirse kaybolmasın diye ara sıra yedek alıp kendinize WhatsApp ya da e-posta ile gönderin.</p>
          {veri.ayarlar.sonYedek ? (
            <div className="uyari uyari--yesil" style={{ marginTop: '0.5rem' }}>
              <Check aria-hidden />
              <span>Son yedek: {kisaTarih(isoTarih(new Date(veri.ayarlar.sonYedek)))}</span>
            </div>
          ) : (
            <div className="uyari uyari--sari" style={{ marginTop: '0.5rem' }}>
              <TriangleAlert aria-hidden />
              <span>
                <span className="uyari__baslik">Hiç yedek almadınız.</span>
                Telefon bozulur ya da kaybolursa bilgiler de kaybolur.
              </span>
            </div>
          )}
          <div className="dugme-yigini" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => void yedekAl()}>
              <Share2 aria-hidden /> Yedek al ve gönder
            </button>
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => dosyaRef.current?.click()}>
              <Upload aria-hidden /> Yedekten geri yükle
            </button>
            <input
              ref={dosyaRef}
              type="file"
              accept=".txt,.json,text/plain,application/json"
              className="gizli"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) geriYukle(f);
                e.target.value = '';
              }}
            />
            {geriYuklemeHatasi && <p className="alan__hata" role="alert">{geriYuklemeHatasi}</p>}
            <button type="button" className="dugme dugme--sade dugme--tam" aria-expanded={yedeklerAcik} onClick={() => setYedeklerAcik(!yedeklerAcik)}>
              <RotateCcw aria-hidden /> {yedeklerAcik ? 'Otomatik yedekleri gizle' : 'Telefondaki otomatik yedekler'}
            </button>
          </div>
          {yedeklerAcik && (
            <div style={{ marginTop: '0.75rem' }}>
              <p className="ipucu">Uygulama her gün ilk açılışta kendiliğinden bir kopya saklar (son 7 gün). Bir şeyler ters giderse eski bir güne dönebilirsiniz.</p>
              {yedekler.length === 0 ? (
                <p className="ipucu" style={{ marginTop: '0.5rem' }}>Henüz otomatik yedek yok.</p>
              ) : (
                <ul className="liste" style={{ marginTop: '0.5rem' }}>
                  {yedekler.map((y) => (
                    <li key={y.tarih} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 0.25rem' }}>
                      <span className="satir__govde">
                        <span className="satir__ad" style={{ display: 'block' }}>{kisaTarih(y.tarih.slice(0, 10))}{y.tarih.length > 10 ? ` ${y.tarih.slice(11)}` : ''}</span>
                        <span className="satir__alt">{y.ogrenciSayisi} öğrenci</span>
                      </span>
                      <button
                        type="button"
                        className="dugme dugme--ikincil dugme--kucuk"
                        onClick={async () => {
                          const v = otomatikYedekOku(y.tarih);
                          if (!v) return useDepo.getState().bildir('Bu yedek okunamadı. Başka bir gün deneyin.', 'hata');
                          if (await onayIste({ baslik: `${kisaTarih(y.tarih.slice(0, 10))} tarihine dönülsün mü?`, metin: `O günkü bilgiler (${ozet(v)}) geri gelecek. Sonradan yaptığınız değişiklikler kaybolur.`, evet: 'Evet, o güne dön' })) {
                            islemOncesiYedek(veri, '(eski güne dönmeden önce)');
                            islemler.tumVeriyiDegistir(v, 'Eski yedeğe dönüldü');
                          }
                        }}
                      >
                        Bu güne dön
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        <section className="bolum">
          <h2 style={{ marginBottom: '0.75rem' }}>Telefon takvimi ve ana ekran</h2>
          <div className="dugme-yigini">
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git('/ayarlar/takvim')}>
              <CalendarDays aria-hidden /> Derslerimi telefon takvimine ekle
            </button>
            <AnaEkranaEkle />
          </div>
        </section>

        <section className="bolum">
          <h2 style={{ marginBottom: '0.75rem' }}>Dersler</h2>
          <Secimler
            etiket="Gün bitince işaretlemediğim dersler"
            secenekler={[
              { deger: 'evet', etiket: 'Yapıldı sayılsın', aciklama: 'Sadece iptalleri işaretlersiniz (önerilen)' },
              { deger: 'hayir', etiket: 'Beklesin', aciklama: 'Her dersi tek tek işaretlersiniz' },
            ]}
            deger={veri.ayarlar.otomatikYapildi ? 'evet' : 'hayir'}
            onDegis={(v) => islemler.ayarlariGuncelle({ otomatikYapildi: v === 'evet' }, 'Ayar kaydedildi')}
            sutun="ikili"
          />
          <div style={{ marginTop: '1rem' }}>
            <TarihAlani
              etiket="YKS (TYT) tarihi"
              deger={veri.ayarlar.sinavTarihi ?? ''}
              onDegis={(v) => islemler.ayarlariGuncelle({ sinavTarihi: v }, 'Sınav tarihi kaydedildi')}
              hizli="yok"
            />
            <p className="ipucu" style={{ marginTop: '0.375rem' }}>Koçluk sayfasındaki geri sayım bu tarihe göre. 2027 YKS: TYT 19 Haziran 2027.</p>
          </div>
        </section>

        {gecmis.length > 0 && (
          <section className="bolum">
            <h2 style={{ marginBottom: '0.5rem' }}>Son yaptıklarınız</h2>
            <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
              {[...gecmis].reverse().slice(0, 5).map((g, i) => (
                <li key={i}>{g.aciklama}</li>
              ))}
            </ul>
            <button type="button" className="dugme dugme--ikincil dugme--tam" style={{ marginTop: '0.75rem' }} onClick={geriAl}>
              <Undo2 aria-hidden /> Son işlemi geri al: {gecmis.at(-1)?.aciklama}
            </button>
          </section>
        )}

        <section className="bolum">
          <h2 style={{ marginBottom: '0.75rem' }}>Örnek bilgiler</h2>
          {veri.ayarlar.ornekVeri ? (
            <>
              <p>Şu an örnek öğrencilerle deniyorsunuz. Hazır olduğunuzda örnekleri silip kendi öğrencilerinizi ekleyin.</p>
              <button
                type="button"
                className="dugme dugme--ana dugme--tam"
                style={{ marginTop: '0.75rem' }}
                onClick={async () => {
                  if (await onayIste({ baslik: 'Örnekler silinsin mi?', metin: `Örnek öğrenciler, dersleri ve ödemeleri silinecek. ${kendiOgrencileri ? `Sizin eklediğiniz ${kendiOgrencileri} öğrenci kalacak.` : 'Sonra kendi öğrencilerinizi eklersiniz.'}`, evet: 'Evet, örnekleri sil' })) {
                    islemler.ornekleriSil();
                    git(kendiOgrencileri ? '/ogrenciler' : '/ogrenci-ekle', { degistir: true });
                  }
                }}
              >
                Örnekleri sil, kendi öğrencilerimi ekleyeyim
              </button>
            </>
          ) : veri.ogrenciler.length === 0 ? (
            <button
              type="button"
              className="dugme dugme--ikincil dugme--tam"
              onClick={() => {
                const o = ornekVeri(bugun());
                islemler.tumVeriyiDegistir({ ...o, ayarlar: { ...o.ayarlar, ogretmenAdi: veri.ayarlar.ogretmenAdi, yaziBoyutu: veri.ayarlar.yaziBoyutu } }, 'Örnek bilgiler yüklendi');
                git('/bugun', { degistir: true });
              }}
            >
              Örnek bilgilerle dene
            </button>
          ) : (
            <p className="ipucu">Kendi öğrencileriniz kayıtlı olduğu için örnekler kapalı.</p>
          )}
        </section>

        <section className="bolum">
          <h2 style={{ marginBottom: '0.5rem' }}>Bilgileriniz nerede?</h2>
          <p>
            Bütün bilgiler yalnızca bu telefonda durur. İnternete, bir sunucuya ya da başka bir kişiye gönderilmez. Uygulama internetsiz de çalışır; yalnızca WhatsApp mesajı göndermek için internet gerekir.
          </p>
        </section>

        <section className="bolum">
          <button
            type="button"
            className="dugme dugme--tehlike-cizgi dugme--tam"
            style={{ marginTop: '1rem' }}
            onClick={async () => {
              const yedekle = await secimIste({
                baslik: 'Bütün bilgiler silinsin mi?',
                metin: 'Bütün öğrenciler, dersler, ödemeler ve koçluk kayıtları silinir. Silmeden önce yedek almanızı öneririm.',
                evet: 'Önce yedek al',
                hayir: 'Yedek almadan devam et',
              });
              // Pencere kapatıldıysa ya da yedekten vazgeçildiyse silmeye geçilmez
              if (yedekle === null || (yedekle && !(await yedekAl()))) return;
              const ikinci = await onayIste({
                baslik: 'Emin misiniz?',
                metin: 'Bu işlemden sonra bilgiler yalnızca yedek dosyasından geri yüklenebilir.',
                evet: 'Evet, hepsini sil',
                tehlikeli: true,
              });
              if (ikinci) {
                islemOncesiYedek(veri, '(hepsini silmeden önce)');
                const b = bosVeri();
                islemler.tumVeriyiDegistir({ ...b, ayarlar: { ...b.ayarlar, yaziBoyutu: veri.ayarlar.yaziBoyutu } }, 'Bütün bilgiler silindi');
                git('/bugun', { degistir: true });
              }
            }}
          >
            <Trash2 aria-hidden /> Bütün bilgileri sil
          </button>
          <p className="ipucu" style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            {UYGULAMA_ADI}, sürüm 1.0. İnternet olmadan da çalışır.
          </p>
        </section>
      </main>
      {yardim.pencere}
    </>
  );
}
