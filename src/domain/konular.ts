import veri from '../data/konular.json';
import type { KonuDurumu, Ogrenci } from './types';

export interface Unite {
  unite: string;
  konular: string[];
}

export interface KonuListesi {
  anahtar: string;
  ad: string;
  aciklama?: string;
  uniteler: Unite[];
}

const SINIF_LISTELERI = veri.siniflar as Record<string, Unite[]>;
const PROGRAMLAR = veri.sinifProgramlari as Record<string, string>;

export const KONU_KAYNAK_NOTU: string = veri.kaynakNotu;

export function tumListeler(): KonuListesi[] {
  return [
    ...['9', '10', '11', '12'].map((s) => ({
      anahtar: `sinif-${s}`,
      ad: `${s}. sınıf matematik`,
      aciklama: PROGRAMLAR[s],
      uniteler: SINIF_LISTELERI[s] ?? [],
    })),
    { anahtar: 'tyt', ad: 'TYT Matematik', uniteler: veri.tyt as Unite[] },
    { anahtar: 'ayt', ad: 'AYT Matematik', uniteler: veri.ayt as Unite[] },
  ];
}

/** Öğrenciye uygun konu listeleri: sınıfının listesi; 12/mezun ya da koçluk öğrencisiyse TYT ve AYT */
export function ogrenciListeleri(o: Ogrenci): KonuListesi[] {
  const hepsi = tumListeler();
  const sonuc: KonuListesi[] = [];
  if (['9', '10', '11', '12'].includes(o.sinif)) sonuc.push(hepsi.find((l) => l.anahtar === `sinif-${o.sinif}`)!);
  const yks = o.sinif === '12' || o.sinif === 'mezun' || o.kocluk?.aktif;
  if (yks) {
    sonuc.push(hepsi.find((l) => l.anahtar === 'tyt')!);
    const alan = o.kocluk?.alan;
    if (!alan || alan === 'SAY' || alan === 'EA') sonuc.push(hepsi.find((l) => l.anahtar === 'ayt')!);
  }
  if (!sonuc.length) sonuc.push(...hepsi);
  return sonuc;
}

export const konuAnahtari = (liste: string, unite: string, konu: string) => `${liste}|${unite}|${konu}`;

/** Anahtardan konu adı. Liste sonradan değişse de eski kayıtların adı okunabilsin diye anahtarın kendisinden alınır. */
export const konuAdi = (anahtar: string) => anahtar.split('|').at(-1) ?? anahtar;

/** Konunun bulunduğu liste: 'tyt', 'ayt', 'sinif-11' */
export const konununListesi = (anahtar: string) => anahtar.split('|')[0];

/** Düğmeye sığan kısa liste adı: '11. sınıf', 'TYT' */
export const listeKisaAdi = (l: KonuListesi) =>
  l.anahtar.startsWith('sinif-') ? `${l.anahtar.slice(6)}. sınıf` : l.ad.replace(' Matematik', '');

export const KONU_DURUM_ADLARI: Record<KonuDurumu, string> = {
  calisiliyor: 'Çalışıyoruz',
  tamam: 'Bitti',
  tekrar: 'Tekrar lazım',
};

export function listeIlerlemesi(liste: KonuListesi, durumlar: Record<string, KonuDurumu>): { tamam: number; toplam: number } {
  let tamam = 0;
  let toplam = 0;
  for (const u of liste.uniteler) {
    for (const k of u.konular) {
      toplam++;
      if (durumlar[konuAnahtari(liste.anahtar, u.unite, k)] === 'tamam') tamam++;
    }
  }
  return { tamam, toplam };
}
