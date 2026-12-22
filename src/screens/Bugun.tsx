import { useMemo, useState } from 'react';
import { CalendarPlus, Check, HandCoins, Package, RotateCcw, Save, Settings, Sun, UserPlus, X } from 'lucide-react';
import { Baslik, BosDurum } from '../components/Iskelet';
import { useDepo, islemler } from '../store/depo';
import { dersOlaylari, gununDersleri, haftalikYuk, iptalMi, telafiBekleyenler, type DersOlayi } from '../domain/program';
import { tumHesaplar } from '../domain/hesap';
import { bitisSaati, bugun, dakikaya, gunEkle, gunFarki, goreceliGun, isoTarih, simdikiDakika, sureYazi, toplamSaatYazi, uzunTarih } from '../lib/tarih';
import { DersPenceresi } from '../components/DersPenceresi';
import { EkDersPenceresi } from '../components/EkDersPenceresi';
import { DurumRozeti } from '../components/DurumRozeti';
import { GecenDers } from '../components/GecenDers';
import { HatirlatmaKarti } from '../components/Hatirlatmalar';
import { konuYazi } from '../domain/dersNotu';
import { useYardim } from '../components/Yardim';
import { git } from '../lib/rota';
import { tl } from '../lib/para';
import { adinin, saate } from '../lib/turkce';
import { useSimdi } from '../lib/useSimdi';

function selamlama(dk: number): string {
  if (dk < 5 * 60) return 'İyi akşamlar'; // gece yarısından sonra da "İyi geceler" değil: o vedalaşma sözü
  if (dk < 11 * 60) return 'Günaydın';
  if (dk < 18 * 60) return 'İyi günler';
  return 'İyi akşamlar';
}

export function Bugun() {
  const veri = useDepo((s) => s.veri);
  const simdi = useSimdi();
  const bugunT = bugun(simdi);
  const yardim = useYardim('bugun');
  const [secili, setSecili] = useState<{ olay: DersOlayi; adim?: 'ana' | 'yapilmadi' } | null>(null);
  const [ekDers, setEkDers] = useState(false);

  const dersler = useMemo(() => gununDersleri(veri, bugunT, bugunT), [veri, bugunT]);
  const yarin = useMemo(() => gununDersleri(veri, gunEkle(bugunT, 1), bugunT).filter((o) => !iptalMi(o)), [veri, bugunT]);
  const telafi = useMemo(() => telafiBekleyenler(veri), [veri]);
  const hesaplar = useMemo(() => tumHesaplar(veri, bugunT), [veri, bugunT]);
  const yuk = haftalikYuk(veri, bugunT);

  const dk = simdikiDakika(simdi);
  const siradaki = dersler.find((o) => o.durum === 'planli' && dakikaya(o.saat) + o.sureDk > dk);

  const aktifOgrenci = veri.ogrenciler.filter((o) => !o.ayrilisTarihi).length;
  const paketiBitenler = hesaplar.filter((h) => h.paket && h.paket.kalan === 0 && h.paket.paketSayisi > 0);
  const borclular = hesaplar.filter((h) => h.bakiye > 0.009);
  /** Son yedeğin üzerinden geçen gün; hiç alınmadıysa null */
  const yedekGunu = veri.ayarlar.sonYedek ? gunFarki(isoTarih(new Date(veri.ayarlar.sonYedek)), bugunT) : null;
  const yedekGerekli = aktifOgrenci > 0 && !veri.ayarlar.ornekVeri && (yedekGunu === null || yedekGunu > 7);

  // Otomatik "yapıldı" kapalıysa işaretlenmeyen dersler borca yazılmaz: unutulmasın diye burada sorulur
  const isaretsiz = useMemo(
    () =>
      veri.ayarlar.otomatikYapildi
        ? []
        : dersOlaylari(veri, gunEkle(bugunT, -60), gunEkle(bugunT, -1), bugunT)
            .filter((o) => o.durum === 'planli')
            .reverse(),
    [veri, bugunT],
  );

  // Bugünden sonra ilk ders günü (bugün dersi yoksa göstermek için)
  const sonrakiDersGunu = useMemo(() => {
    if (dersler.some((o) => !iptalMi(o))) return null;
    const ileri = dersOlaylari(veri, gunEkle(bugunT, 1), gunEkle(bugunT, 14), bugunT).find((o) => !iptalMi(o));
    return ileri ?? null;
  }, [veri, bugunT, dersler]);

  const ogr = (id: string) => veri.ogrenciler.find((o) => o.id === id);
  const ad = veri.ayarlar.ogretmenAdi.trim();

  return (
    <>
      <Baslik
        defter
        baslik="Bugün"
        alt={uzunTarih(bugunT, true)}
        onYardim={yardim.ac}
      />
      <main className="sayfa">
        <p className="karsilama">
          {selamlama(dk)}
          {ad ? `, ${ad}` : ''}.{' '}
          {dersler.filter((o) => !iptalMi(o)).length > 0
            ? `Bugün ${dersler.filter((o) => !iptalMi(o)).length} dersiniz var.`
            : aktifOgrenci > 0
              ? 'Bugün dersiniz yok.'
              : ''}
        </p>

        {veri.ayarlar.ornekVeri && (
          <div className="uyari uyari--mavi">
            <Sun aria-hidden />
            <span>
              <span className="uyari__baslik">Şu an örnek bilgilerle deniyorsunuz</span>
              İstediğiniz gibi dokunun, hiçbir şey bozulmaz. Hazır olunca Ayarlar sayfasından örnekleri silip kendi öğrencilerinizi ekleyin.
              <button type="button" className="dugme dugme--ikincil dugme--kucuk" style={{ marginTop: '0.5rem', display: 'flex' }} onClick={() => git('/ayarlar')}>
                Ayarlar'a git
              </button>
            </span>
          </div>
        )}

        <HatirlatmaKarti />

        {aktifOgrenci === 0 && (
          <BosDurum Simge={UserPlus} baslik="Hoş geldiniz" metin="Önce öğrencilerinizi ve ders saatlerini ekleyelim. Bir kere eklemeniz yeterli, her hafta kendiliğinden tekrar eder.">
            <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => git('/ogrenci-ekle')}>
              <UserPlus aria-hidden /> İlk öğrencimi ekle
            </button>
          </BosDurum>
        )}

        {dersler.length > 0 && (
          <section className="bolum" aria-labelledby="bugun-dersler">
            <h2 id="bugun-dersler" className="gizli">
              Bugünkü dersler
            </h2>
            <ul className="liste" style={{ borderTop: 0 }}>
              {dersler.map((o) => {
                const ogrenci = ogr(o.ogrenciId);
                if (!ogrenci) return null;
                const siradakiMi = siradaki?.anahtar === o.anahtar;
                const iptal = iptalMi(o);
                return (
                  <li key={o.anahtar} className={`ders ${siradakiMi ? 'ders--siradaki' : ''} ${iptal ? 'ders--iptal' : ''}`} style={{ borderBottom: undefined }}>
                    {siradakiMi && <span className="siradaki-etiketi">Sıradaki ders</span>}
                    <div className="ders__ust">
                      <div className="ders__saat">
                        {o.saat}
                        <span className="ders__bitis">{saate(bitisSaati(o.saat, o.sureDk))} kadar</span>
                      </div>
                      <div className="ders__bilgi">
                        <button
                          type="button"
                          onClick={() => setSecili({ olay: o })}
                          style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', color: 'inherit' }}
                        >
                          <span className="ders__ad" style={{ textDecoration: iptal ? 'line-through' : 'underline', textDecorationThickness: iptal ? 2 : 1, textUnderlineOffset: 4 }}>
                            {ogrenci.ad}
                          </span>
                        </button>
                        <div className="ders__meta">
                          <span>{sureYazi(o.sureDk)}</span>
                          {o.tur === 'kocluk' && <span className="rozet rozet--mavi">Koçluk</span>}
                          {o.kayit?.yerineGectigiDersId && <span className="rozet rozet--turuncu">Telafi</span>}
                          {o.durum !== 'planli' && <DurumRozeti olay={o} />}
                        </div>
                        {konuYazi(o.kayit) && <div className="not-kutusu">Konu: {konuYazi(o.kayit)}</div>}
                      </div>
                    </div>
                    {!iptal && <GecenDers olay={o} ogrenci={ogrenci} kisa />}
                    {o.durum === 'planli' && (
                      <div className="ders__eylemler dugme-satiri">
                        <button
                          type="button"
                          className="dugme dugme--basari"
                          onClick={() => islemler.dersKaydet(o, { durum: 'yapildi' }, `${ogrenci.ad}: ders yapıldı`)}
                          aria-label={`${ogrenci.ad}, saat ${o.saat}: ders yapıldı`}
                        >
                          <Check aria-hidden /> Yapıldı
                        </button>
                        <button
                          type="button"
                          className="dugme dugme--tehlike-cizgi"
                          onClick={() => setSecili({ olay: o, adim: 'yapilmadi' })}
                          aria-label={`${ogrenci.ad}, saat ${o.saat}: İptal / ertele`}
                        >
                          <X aria-hidden /> İptal / ertele
                        </button>
                      </div>
                    )}
                    {o.durum !== 'planli' && (
                      <div className="ders__eylemler">
                        <button type="button" className="dugme dugme--sade dugme--kucuk" onClick={() => setSecili({ olay: o })}>
                          {o.durum === 'yapildi' ? 'Konu, ödev, veliye mesaj' : 'Değiştir'}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {aktifOgrenci > 0 && dersler.length === 0 && (
          <div className="bos" style={{ paddingTop: '1.5rem', paddingBottom: '1rem' }}>
            <h2>Bugün ders yok</h2>
            {sonrakiDersGunu && (
              <p>
                Sıradaki ders: {goreceliGun(sonrakiDersGunu.tarih, bugunT)} saat {sonrakiDersGunu.saat}, {ogr(sonrakiDersGunu.ogrenciId)?.ad}
              </p>
            )}
          </div>
        )}

        {isaretsiz.length > 0 && (
          <section className="bolum" aria-labelledby="isaretsiz-baslik">
            <h2 id="isaretsiz-baslik">İşaretlenmeyen {isaretsiz.length} ders var</h2>
            <p className="ipucu" style={{ marginBottom: '0.5rem' }}>İşaretlenene kadar ücreti borca eklenmez. Dokunun, yapılıp yapılmadığını seçin.</p>
            <ul className="liste">
              {isaretsiz.slice(0, 5).map((o) => (
                <li key={o.anahtar}>
                  <button type="button" className="satir-dugme" onClick={() => setSecili({ olay: o })}>
                    <span className="satir__govde">
                      <span className="satir__ad" style={{ display: 'block' }}>{ogr(o.ogrenciId)?.ad}</span>
                      <span className="satir__alt" style={{ display: 'block' }}>
                        {goreceliGun(o.tarih, bugunT)} {o.saat}
                      </span>
                    </span>
                    <DurumRozeti olay={o} />
                  </button>
                </li>
              ))}
            </ul>
            {isaretsiz.length > 5 && <p className="ipucu" style={{ marginTop: '0.5rem' }}>Bunları işaretledikçe diğer {isaretsiz.length - 5} ders de burada görünür.</p>}
          </section>
        )}

        {/* Uyarılar: yalnızca dikkat gereken şeyler */}
        {telafi.length > 0 && (
          <button type="button" className="uyari uyari--sari" onClick={() => git('/telafi')}>
            <RotateCcw aria-hidden />
            <span>
              <span className="uyari__baslik">Telafisi bekleyen {telafi.length} ders var</span>
              {telafi
                .slice(0, 3)
                .map((t) => ogr(t.ogrenciId)?.ad)
                .filter(Boolean)
                .join(', ')}
              {telafi.length > 3 ? '…' : ''}. Dokunun, gün ayarlayalım.
            </span>
          </button>
        )}

        {paketiBitenler.map((h) => {
          const o = ogr(h.ogrenciId);
          if (!o) return null;
          return (
            <button key={h.ogrenciId} type="button" className="uyari uyari--sari" onClick={() => git(`/ogrenci/${o.id}`)}>
              <Package aria-hidden />
              <span>
                <span className="uyari__baslik">{adinin(o.ad)} ders paketi bitti</span>
                Sonraki ders yeni pakete sayılacak ({tl(o.ucret.tutar)}).
              </span>
            </button>
          );
        })}

        {borclular.length > 0 && (
          <button type="button" className="uyari uyari--kirmizi" onClick={() => git('/odemeler')}>
            <HandCoins aria-hidden />
            <span>
              <span className="uyari__baslik">
                {borclular.length} öğrencinin borcu var
              </span>
              Toplam {tl(borclular.reduce((t, h) => t + h.bakiye, 0))}. Dokunun, ayrıntıları görün.
            </span>
          </button>
        )}

        {yedekGerekli && (
          <button type="button" className="uyari uyari--mavi" onClick={() => git('/ayarlar')}>
            <Save aria-hidden />
            <span>
              <span className="uyari__baslik">Yedek alma zamanı</span>
              {yedekGunu === null ? 'Henüz hiç yedek almadınız.' : `Son yedeğin üzerinden ${yedekGunu} gün geçti.`} Telefonunuz bozulursa bilgiler kaybolmasın.
            </span>
          </button>
        )}

        {yarin.length > 0 && (
          <section className="bolum" aria-labelledby="yarin-baslik">
            <div className="bolum__baslik">
              <h2 id="yarin-baslik">Yarın</h2>
            </div>
            <ul className="liste">
              {yarin.map((o) => (
                <li key={o.anahtar}>
                  <button type="button" className="satir-dugme" onClick={() => setSecili({ olay: o })}>
                    <span className="hafta-ders__saat">{o.saat}</span>
                    <span className="satir__govde">
                      <span className="satir__ad">{ogr(o.ogrenciId)?.ad}</span>
                      <span className="satir__alt" style={{ display: 'block' }}>
                        {sureYazi(o.sureDk)}
                        {o.tur === 'kocluk' ? ' · Koçluk' : ''}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {aktifOgrenci > 0 && (
          <>
            <div className="ozet">
              <div className="ozet__kutu">
                <div className="ozet__deger">{toplamSaatYazi(yuk.ders)}</div>
                <div className="ozet__etiket">haftalık ders</div>
              </div>
              <div className="ozet__kutu">
                <div className="ozet__deger">{aktifOgrenci}</div>
                <div className="ozet__etiket">öğrenci</div>
              </div>
            </div>
            <div className="dugme-yigini" style={{ marginTop: '1.25rem' }}>
              <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => git('/odeme-al')}>
                <HandCoins aria-hidden /> Ödeme aldım
              </button>
              <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setEkDers(true)}>
                <CalendarPlus aria-hidden /> Ek ders ekle
              </button>
              <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => git('/ayarlar')}>
                <Settings aria-hidden /> Ayarlar ve yedekleme
              </button>
            </div>
          </>
        )}
      </main>

      <DersPenceresi olay={secili?.olay ?? null} baslangicAdimi={secili?.adim ?? 'ana'} onKapat={() => setSecili(null)} />
      <EkDersPenceresi acik={ekDers} onKapat={() => setEkDers(false)} />
      {yardim.pencere}
    </>
  );
}
