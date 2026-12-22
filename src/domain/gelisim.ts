import type { Deneme, DenemeTuru, ISODate, OdevDurumu, Veri } from './types';
import { konuYazi } from './dersNotu';
import { ogrenciDenemeleri } from './kocluk';
import { dersOlaylari } from './program';
import { ayEkle, gunEkle } from '../lib/tarih';

export interface TekrarEdenKonu {
  anahtar: string;
  /** Kaç denemede yanlış yapıldı */
  kez: number;
}

/** Son denemelerde yanlış yapılan konular, en çok tekrar edenden başlayarak (eşitse en son görülen önce) */
export function tekrarEdenKonular(denemeler: Deneme[], sonKac = 5): TekrarEdenKonu[] {
  const sayac = new Map<string, number>();
  // En yeni denemeden başlanır; Map ekleme sırasını koruduğu için eşitlikte yeni konu önde kalır
  for (const d of denemeler.slice(-sonKac).reverse()) {
    for (const k of new Set(d.yanlisKonular ?? [])) sayac.set(k, (sayac.get(k) ?? 0) + 1);
  }
  return [...sayac].map(([anahtar, kez]) => ({ anahtar, kez })).sort((a, b) => b.kez - a.kez);
}

export interface GelisimDersi {
  tarih: ISODate;
  konu?: string;
  odev?: string;
  odevDurumu?: OdevDurumu;
}

export interface AylikGelisim {
  dersSayisi: number;
  dersDakika: number;
  koclukSayisi: number;
  /** Konusu ya da ödevi yazılmış dersler, tarih sırasıyla */
  dersler: GelisimDersi[];
  /** Bu ay verilen ve kontrol edilen ödevler */
  odevler: Record<OdevDurumu, number>;
  /** Bu ayki denemeler, eskiden yeniye */
  denemeler: Deneme[];
  /** Ay sonuna kadarki son denemeler (grafik için), türe göre */
  netGecmisi: Record<DenemeTuru, Deneme[]>;
  tekrarKonulari: TekrarEdenKonu[];
}

/**
 * Bir öğrencinin bir ayı: veliye gidecek gelişim raporunun içeriği.
 * Ücret, borç, öğretmenin kendine notları ve görüşme notları bilerek burada yoktur.
 */
export function aylikGelisim(veri: Veri, ogrenciId: string, ay: string, bugunT: ISODate): AylikGelisim {
  const bas = `${ay}-01`;
  const aySonu = gunEkle(ayEkle(bas, 1), -1);
  const bit = aySonu < bugunT ? aySonu : bugunT;
  const olaylar = bit < bas ? [] : dersOlaylari(veri, bas, bit, bugunT).filter((o) => o.ogrenciId === ogrenciId && o.durum === 'yapildi');
  const dersler = olaylar.filter((o) => o.tur === 'ders');
  const odevler: AylikGelisim['odevler'] = { yapti: 0, yarim: 0, yapmadi: 0 };
  for (const o of dersler) if (o.kayit?.odev && o.kayit.odevDurumu) odevler[o.kayit.odevDurumu]++;

  const denemeler = ogrenciDenemeleri(veri, ogrenciId).filter((d) => d.tarih <= aySonu);
  const buAy = denemeler.filter((d) => d.tarih >= bas);
  return {
    dersSayisi: dersler.length,
    dersDakika: dersler.reduce((t, o) => t + o.sureDk, 0),
    koclukSayisi: olaylar.length - dersler.length,
    dersler: dersler
      .map((o) => ({ tarih: o.tarih, konu: konuYazi(o.kayit), odev: o.kayit?.odev, odevDurumu: o.kayit?.odevDurumu }))
      .filter((d) => d.konu || d.odev),
    odevler,
    denemeler: buAy,
    netGecmisi: {
      TYT: denemeler.filter((d) => d.tur === 'TYT').slice(-8),
      AYT: denemeler.filter((d) => d.tur === 'AYT').slice(-8),
    },
    tekrarKonulari: tekrarEdenKonular(buAy, buAy.length),
  };
}

/** '3 tam, 1 yarım, 1 yapılmadı'; kontrol edilen ödev yoksa null */
export function odevOzeti(o: AylikGelisim['odevler']): string | null {
  const parcalar = [o.yapti && `${o.yapti} tam`, o.yarim && `${o.yarim} yarım`, o.yapmadi && `${o.yapmadi} yapılmadı`].filter(Boolean);
  return parcalar.length ? parcalar.join(', ') : null;
}

export const gelisimBosMu = (g: AylikGelisim) => g.dersSayisi === 0 && g.koclukSayisi === 0 && g.denemeler.length === 0;
