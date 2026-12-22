import type { Deneme, DenemeBolumu, DenemeTuru, HaftalikHedef, ISODate, SinavAlani, Veri } from './types';
import { haftaBasi } from '../lib/tarih';

/** Net = doğru − yanlış / 4 (ÖSYM kuralı: 4 yanlış 1 doğruyu götürür) */
export function net(b: Pick<DenemeBolumu, 'dogru' | 'yanlis'>): number {
  return Math.round((b.dogru - b.yanlis / 4) * 100) / 100;
}

export function toplamNet(d: Pick<Deneme, 'bolumler'>): number {
  return Math.round(d.bolumler.reduce((t, b) => t + net(b), 0) * 100) / 100;
}

export function bolumHatasi(b: DenemeBolumu): string | null {
  if (b.dogru < 0 || b.yanlis < 0) return 'Sayılar eksi olamaz';
  if (b.dogru + b.yanlis > b.soru)
    return `${b.ad}: doğru ile yanlışın toplamı ${b.soru} soruyu geçemez`;
  return null;
}

/** Net değerini Türkçe yazar: 78.25 -> '78,25' */
export function netYazi(n: number): string {
  return String(Math.round(n * 100) / 100).replace('.', ',');
}

export const TYT_BOLUMLERI: { ad: string; soru: number }[] = [
  { ad: 'Türkçe', soru: 40 },
  { ad: 'Sosyal Bilimler', soru: 20 },
  { ad: 'Temel Matematik', soru: 40 },
  { ad: 'Fen Bilimleri', soru: 20 },
];

/** Yanlış konuların seçilebildiği test (konu listeleri yalnızca matematik için var) */
export const matematikMi = (b: Pick<DenemeBolumu, 'ad'>) => b.ad.includes('Matematik');

export const AYT_BOLUMLERI: Record<Exclude<SinavAlani, 'TYT'>, { ad: string; soru: number }[]> = {
  SAY: [
    { ad: 'Matematik', soru: 40 },
    { ad: 'Fizik', soru: 14 },
    { ad: 'Kimya', soru: 13 },
    { ad: 'Biyoloji', soru: 13 },
  ],
  EA: [
    { ad: 'Matematik', soru: 40 },
    { ad: 'Edebiyat', soru: 24 },
    { ad: 'Tarih-1', soru: 10 },
    { ad: 'Coğrafya-1', soru: 6 },
  ],
  SOZ: [
    { ad: 'Edebiyat', soru: 24 },
    { ad: 'Tarih-1', soru: 10 },
    { ad: 'Coğrafya-1', soru: 6 },
    { ad: 'Tarih-2', soru: 11 },
    { ad: 'Coğrafya-2', soru: 11 },
    { ad: 'Felsefe Grubu', soru: 12 },
    { ad: 'Din Kültürü', soru: 6 },
  ],
  DIL: [{ ad: 'Yabancı Dil (YDT)', soru: 80 }],
};

export const ALAN_ADLARI: Record<SinavAlani, string> = {
  SAY: 'Sayısal',
  EA: 'Eşit Ağırlık',
  SOZ: 'Sözel',
  DIL: 'Dil',
  TYT: 'Sadece TYT',
};

export function denemeBolumleri(tur: DenemeTuru, alan: SinavAlani): DenemeBolumu[] {
  const sablon = tur === 'TYT' || alan === 'TYT' ? TYT_BOLUMLERI : AYT_BOLUMLERI[alan];
  return sablon.map((b) => ({ ...b, dogru: 0, yanlis: 0 }));
}

export function ogrenciDenemeleri(veri: Veri, ogrenciId: string, tur?: DenemeTuru): Deneme[] {
  return veri.denemeler
    .filter((d) => d.ogrenciId === ogrenciId && (!tur || d.tur === tur))
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
}

export interface NetEgilimi {
  son?: number;
  onceki?: number;
  fark?: number;
  ortalama?: number;
  enYuksek?: number;
}

export function netEgilimi(denemeler: Deneme[]): NetEgilimi {
  if (!denemeler.length) return {};
  const netler = denemeler.map(toplamNet);
  const son = netler.at(-1);
  const onceki = netler.length > 1 ? netler.at(-2) : undefined;
  const ortalama = Math.round((netler.reduce((t, n) => t + n, 0) / netler.length) * 100) / 100;
  return {
    son,
    onceki,
    fark: son !== undefined && onceki !== undefined ? Math.round((son - onceki) * 100) / 100 : undefined,
    ortalama,
    enYuksek: Math.max(...netler),
  };
}

/** Bölüm bazında son denemelerin ortalama neti — en zayıf bölümü bulmak için */
export function bolumOrtalamalari(denemeler: Deneme[], sonKac = 3): { ad: string; ortalamaNet: number; soru: number }[] {
  const son = denemeler.slice(-sonKac);
  const map = new Map<string, { toplam: number; adet: number; soru: number }>();
  for (const d of son) {
    for (const b of d.bolumler) {
      const m = map.get(b.ad) ?? { toplam: 0, adet: 0, soru: b.soru };
      m.toplam += net(b);
      m.adet++;
      map.set(b.ad, m);
    }
  }
  return [...map.entries()].map(([ad, m]) => ({
    ad,
    soru: m.soru,
    ortalamaNet: Math.round((m.toplam / m.adet) * 100) / 100,
  }));
}

export function haftaninHedefleri(veri: Veri, ogrenciId: string, tarih: ISODate): HaftalikHedef[] {
  const hafta = haftaBasi(tarih);
  return veri.hedefler.filter((h) => h.ogrenciId === ogrenciId && h.hafta === hafta);
}

export function hedefOzeti(hedefler: HaftalikHedef[]): { tamam: number; toplam: number; soru: number; hedefSoru: number } {
  return {
    tamam: hedefler.filter((h) => h.tamam).length,
    toplam: hedefler.length,
    soru: hedefler.reduce((t, h) => t + (h.cozulenSoru ?? 0), 0),
    hedefSoru: hedefler.reduce((t, h) => t + (h.hedefSoru ?? 0), 0),
  };
}

export function koclukOgrencileri(veri: Veri) {
  return veri.ogrenciler.filter((o) => o.kocluk?.aktif && !o.ayrilisTarihi);
}
