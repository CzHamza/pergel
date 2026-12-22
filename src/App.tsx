import { useEffect, useState, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { Sekmeler } from './components/Iskelet';
import { Bildirim } from './components/Bildirim';
import { OnayPenceresi } from './components/Onay';
import { BildirimdenDers } from './components/Hatirlatmalar';
import { useDepo, gunlukOtomatikYedek, kayitHatasiDinle } from './store/depo';
import { git, useYol } from './lib/rota';
import { kaliciDepolamaIste } from './lib/paylas';
import { ANDROID } from './lib/yerel';
import { Bugun } from './screens/Bugun';
import { Hafta } from './screens/Hafta';
import { Ogrenciler } from './screens/Ogrenciler';
import { OgrenciDetay } from './screens/OgrenciDetay';
import { OgrenciFormu } from './screens/OgrenciFormu';
import { HesapDokumu } from './screens/HesapDokumu';
import { GelisimRaporu } from './screens/GelisimRaporu';
import { Odemeler } from './screens/Odemeler';
import { OdemeAl } from './screens/OdemeAl';
import { AylikRaporSayfasi } from './screens/AylikRapor';
import { Kocluk } from './screens/Kocluk';
import { KoclukOgrenci } from './screens/KoclukOgrenci';
import { DenemeFormu } from './screens/DenemeFormu';
import { Ayarlar } from './screens/Ayarlar';
import { Karsilama } from './screens/Karsilama';
import { BosSaatler, KonularSayfasi, TakvimeEkle, Tatiller, Telafi, YardimSayfasi } from './screens/KucukSayfalar';

const SEKMELI = ['/bugun', '/hafta', '/ogrenciler', '/odemeler', '/kocluk'];

interface Eslesme {
  ekran: ReactNode;
  /** Alt sekmelerde hangisi seçili görünsün; null ise sekmeler gizlenir */
  sekme: string | null;
}

/** Bozuk yazılmış adres (ör. '%') uygulamayı düşürmesin */
function coz(parca: string): string {
  try {
    return decodeURIComponent(parca);
  } catch {
    return parca;
  }
}

/** Yolu ekrana çevirir. Tanınmayan yol için null döner. */
function eslestir(yol: string): Eslesme | null {
  const p = yol.split('?')[0].split('/').filter(Boolean).map(coz);
  const [a, b, c, d] = p;
  const tek = (ekran: ReactNode, sekme: string | null = null): Eslesme => ({ ekran, sekme });

  switch (a) {
    case 'bugun':
      return p.length === 1 ? tek(<Bugun />, '/bugun') : null;
    case 'hafta':
      return p.length === 1 ? tek(<Hafta />, '/hafta') : null;
    case 'ogrenciler':
      return p.length === 1 ? tek(<Ogrenciler />, '/ogrenciler') : null;
    case 'ogrenci-ekle':
      return tek(<OgrenciFormu key="yeni" />);
    case 'ogrenci':
      if (!b) return null;
      if (!c) return tek(<OgrenciDetay key={b} id={b} />);
      if (c === 'duzenle') return tek(<OgrenciFormu key={`d-${b}`} ogrenciId={b} />);
      if (c === 'hesap') return tek(<HesapDokumu id={b} />);
      if (c === 'konular') return tek(<KonularSayfasi id={b} />);
      if (c === 'gelisim') return tek(<GelisimRaporu key={b} id={b} />);
      return null;
    case 'odemeler':
      return p.length === 1 ? tek(<Odemeler />, '/odemeler') : null;
    case 'odeme-al':
      return tek(<OdemeAl key={b ?? 'genel'} ogrenciId={b} />);
    case 'rapor':
      return tek(<AylikRaporSayfasi />);
    case 'kocluk':
      if (!b) return tek(<Kocluk />, '/kocluk');
      if (c === 'deneme-ekle') return tek(<DenemeFormu key={`y-${b}-${d}`} ogrenciId={b} tur={d} />);
      if (c === 'deneme' && d) return tek(<DenemeFormu key={`d-${d}`} ogrenciId={b} denemeId={d} />);
      return tek(<KoclukOgrenci key={b} id={b} bolum={c} tur={d === 'AYT' ? 'AYT' : 'TYT'} />);
    case 'ayarlar':
      if (b === 'takvim') return tek(<TakvimeEkle />);
      return b ? null : tek(<Ayarlar />);
    case 'telafi':
      return tek(<Telafi />);
    case 'tatiller':
      return tek(<Tatiller />);
    case 'bos-saatler':
      return tek(<BosSaatler />);
    case 'yardim':
      return tek(<YardimSayfasi />);
    default:
      return null;
  }
}

function useGuncelleme() {
  const [guncelle, setGuncelle] = useState<null | (() => void)>(null);
  useEffect(() => {
    if (ANDROID || import.meta.env.DEV || !('serviceWorker' in navigator)) return;
    let iptal = false;
    let kayit: ServiceWorkerRegistration | undefined;
    // Telefonda uygulama günlerce arka planda açık kalabilir: her dönüşte yeni sürüm var mı bakılır
    const denetle = () => {
      if (document.visibilityState === 'visible') kayit?.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', denetle);
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (iptal) return;
        const yenile = registerSW({
          onNeedRefresh: () => setGuncelle(() => () => void yenile(true)),
          onRegisteredSW: (_adres, r) => {
            kayit = r;
          },
        });
      })
      .catch(() => {
        /* çevrimdışı ilk açılış vb. */
      });
    return () => {
      iptal = true;
      document.removeEventListener('visibilitychange', denetle);
    };
  }, []);
  return guncelle;
}

export function App() {
  const yol = useYol();
  const yaziBoyutu = useDepo((s) => s.veri.ayarlar.yaziBoyutu);
  const karsilama = useDepo((s) => !s.veri.ayarlar.ilkKurulumTamam && s.veri.ogrenciler.length === 0);
  const guncelle = useGuncelleme();

  useEffect(() => {
    document.documentElement.dataset.yazi = yaziBoyutu;
  }, [yaziBoyutu]);

  useEffect(() => {
    kayitHatasiDinle((mesaj) => useDepo.getState().bildir(mesaj, 'hata'));
    void kaliciDepolamaIste();
    // Uygulama kapatılmadan günlerce açık kalırsa da her günün yedeği alınsın
    const yedekle = () => {
      if (document.visibilityState === 'visible') gunlukOtomatikYedek(useDepo.getState().veri);
    };
    yedekle();
    document.addEventListener('visibilitychange', yedekle);
    return () => document.removeEventListener('visibilitychange', yedekle);
  }, []);

  const eslesme = eslestir(yol);
  useEffect(() => {
    if (!eslesme) git('/bugun', { degistir: true });
  }, [eslesme]);

  // İlk açılışta, öğrenci yokken ana sekmeler yerine karşılama ekranı gösterilir
  const karsilamaGoster = karsilama && (!eslesme || (eslesme.sekme !== null && SEKMELI.includes(eslesme.sekme)));
  const sekme = karsilamaGoster ? null : eslesme?.sekme ?? null;

  useEffect(() => {
    // Ekran okuyucular ve klavye için sayfa değişince odağı başlığa taşı
    const h = document.querySelector<HTMLElement>('main h1, header h1');
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }, [yol, karsilamaGoster]);

  return (
    <div className="uygulama" data-sekmesiz={sekme ? undefined : ''}>
      {guncelle && (
        <div className="guncelleme" role="status">
          <span>Uygulamanın yeni sürümü hazır.</span>
          <button type="button" className="dugme dugme--ana dugme--kucuk" onClick={guncelle}>
            <RefreshCw aria-hidden /> Şimdi güncelle
          </button>
        </div>
      )}
      {karsilamaGoster ? <Karsilama /> : eslesme?.ekran}
      {sekme && <Sekmeler aktif={sekme} />}
      <Bildirim sekmesiz={!sekme} />
      {ANDROID && <BildirimdenDers />}
      <OnayPenceresi />
    </div>
  );
}
