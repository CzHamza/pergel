import type { Veri } from './types';
import { dersOlaylari, type DersOlayi } from './program';
import { ornekMi } from './ogrenci';
import { bitisSaati, bugun, dakikaya, gunEkle, GUN_ADLARI, haftaninGunu, tarihtenDate } from '../lib/tarih';
import { saatte } from '../lib/turkce';

/**
 * Ders hatırlatmalarının planı (Android uygulaması). Burada yalnızca "hangi an, hangi yazı" hesaplanır;
 * telefona kurma işi lib/hatirlatici.ts içindedir. Plan her değişiklikte baştan hesaplanır: iptal, erteleme,
 * tatil, ayrılan öğrenci ve saat değişikliği ayrıca ele alınmaz, `dersOlaylari` ne diyorsa o olur.
 */

export interface HatirlatmaAyari {
  acik: boolean;
  /** Dersten kaç dakika önce haber verilsin */
  dakika: number;
  /** Ders bitince "Ders yapıldı mı?" diye sorulsun mu? */
  dersSonu: boolean;
}

export const VARSAYILAN_HATIRLATMA: HatirlatmaAyari = { acik: true, dakika: 30, dersSonu: true };

export const hatirlatmaAyari = (veri: Veri): HatirlatmaAyari => ({ ...VARSAYILAN_HATIRLATMA, ...veri.ayarlar.hatirlatma });

/** once: dersten önce haber, sonra: ders bitince "yapıldı mı?" */
export type HatirlatmaTuru = 'once' | 'sonra';

export interface Hatirlatma {
  /** Aynı dersin aynı hatırlatması hep aynı numarayı alır; ders değişince eskisinin yerine geçer */
  id: number;
  tur: HatirlatmaTuru;
  /** Dersin anahtarı ve günü: bildirime dokununca ders bununla bulunur */
  ders: string;
  tarih: string;
  zaman: Date;
  baslik: string;
  metin: string;
}

/** Uygulama hiç açılmasa da hatırlatmalar bu kadar gün devam eder; her açılışta yeniden uzar */
export const PLAN_GUNU = 35;
/** Android bir uygulamaya en çok 500 alarm verir; pay bırakılır */
export const EN_COK_HATIRLATMA = 300;

/** Metinden 31 bitlik sabit sayı (FNV-1a). Android bildirim numarası 32 bitlik tam sayı olmalı. */
export function hatirlatmaId(tur: HatirlatmaTuru, dersAnahtari: string): number {
  let h = 0x811c9dc5;
  for (const c of `${tur}|${dersAnahtari}`) {
    h ^= c.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return h & 0x7fffffff;
}

/** Günün `dk`. dakikası; 1440'ı geçen değer ertesi güne taşar */
function an(tarih: string, dk: number): Date {
  const d = tarihtenDate(tarih);
  d.setHours(0, dk, 0, 0);
  return d;
}

function yazilar(o: DersOlayi, ad: string, tur: HatirlatmaTuru, otomatikYapildi: boolean): Pick<Hatirlatma, 'baslik' | 'metin'> {
  // Telefon kapalıyken kaçan bildirim açılınca gelir: yazıda "bugün" ya da "30 dakika sonra" denmez
  const zaman = `${GUN_ADLARI[haftaninGunu(o.tarih)]}, ${o.saat}–${bitisSaati(o.saat, o.sureDk)}`;
  const isim = o.tur === 'kocluk' ? 'koçluk' : 'ders';
  if (tur === 'once') return { baslik: `${saatte(o.saat)} ${isim}: ${ad}`, metin: zaman };
  return {
    baslik: `${o.tur === 'kocluk' ? 'Görüşme' : 'Ders'} yapıldı mı? ${ad}`,
    metin: otomatikYapildi ? `${zaman}. Dokunmazsanız "yapıldı" sayılır.` : zaman,
  };
}

/** `simdi`den sonra gelecek bütün hatırlatmalar, zaman sırasıyla */
export function hatirlatmaPlani(veri: Veri, simdi: Date, secenek: { gun?: number; enCok?: number } = {}): Hatirlatma[] {
  const ayar = hatirlatmaAyari(veri);
  if (!ayar.acik) return [];
  const bugunT = bugun(simdi);
  const dun = gunEkle(bugunT, -1);
  const adlar = new Map(veri.ogrenciler.map((o) => [o.id, o.ad]));
  const plan: Hatirlatma[] = [];
  // Dünden başlar: gece yarısını geçen dersin "yapıldı mı?" sorusu bugüne düşer
  for (const o of dersOlaylari(veri, dun, gunEkle(bugunT, secenek.gun ?? PLAN_GUNU), dun)) {
    if (o.durum !== 'planli' || ornekMi(o.ogrenciId)) continue;
    const ad = adlar.get(o.ogrenciId) ?? '';
    const ekle = (tur: HatirlatmaTuru, dk: number) => {
      const zaman = an(o.tarih, dk);
      if (zaman <= simdi) return;
      plan.push({
        id: hatirlatmaId(tur, o.anahtar),
        tur,
        ders: o.anahtar,
        tarih: o.tarih,
        zaman,
        ...yazilar(o, ad, tur, veri.ayarlar.otomatikYapildi),
      });
    };
    const bas = dakikaya(o.saat);
    ekle('once', bas - ayar.dakika);
    if (ayar.dersSonu) ekle('sonra', bas + o.sureDk);
  }
  return plan.sort((a, b) => a.zaman.getTime() - b.zaman.getTime()).slice(0, secenek.enCok ?? EN_COK_HATIRLATMA);
}

/**
 * Ekranda duruyor olabilecek ama artık gereksiz bildirimler: işaretlenen, iptal edilen ya da ertelenen
 * dersler ile başlayalı çok olmuş "ders var" haberleri.
 */
export function gereksizBildirimler(veri: Veri, simdi: Date): number[] {
  const bugunT = bugun(simdi);
  const bas = gunEkle(bugunT, -7);
  const idler: number[] = [];
  for (const o of dersOlaylari(veri, bas, gunEkle(bugunT, 1), bas)) {
    const planli = o.durum === 'planli';
    if (!planli || an(o.tarih, dakikaya(o.saat) + o.sureDk) <= simdi) idler.push(hatirlatmaId('once', o.anahtar));
    if (!planli) idler.push(hatirlatmaId('sonra', o.anahtar));
  }
  return idler;
}

/** Telefondaki kurulu hatırlatmanın değişip değişmediğini anlamak için özeti */
export const hatirlatmaImzasi = (h: Hatirlatma) => `${h.zaman.getTime()}|${h.baslik}|${h.metin}`;

/** Kurulu olanlarla (id → imza) istenen plan arasındaki fark */
export function planFarki(kurulu: ReadonlyMap<number, string>, plan: Hatirlatma[]): { iptal: number[]; kur: Hatirlatma[] } {
  const istenen = new Set(plan.map((h) => h.id));
  return {
    iptal: [...kurulu.keys()].filter((id) => !istenen.has(id)),
    kur: plan.filter((h) => kurulu.get(h.id) !== hatirlatmaImzasi(h)),
  };
}
