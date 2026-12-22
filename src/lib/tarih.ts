import type { Gun, HHMM, ISODate } from '../domain/types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date -> 'YYYY-MM-DD' (yerel saat) */
export function isoTarih(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 'YYYY-MM-DD' -> yerel öğlen 12:00 Date (yaz saati kaymalarına karşı güvenli) */
export function tarihtenDate(t: ISODate): Date {
  const [y, m, g] = t.split('-').map(Number);
  return new Date(y, m - 1, g, 12, 0, 0, 0);
}

export function bugun(simdi: Date = new Date()): ISODate {
  return isoTarih(simdi);
}

export function gunEkle(t: ISODate, gunSayisi: number): ISODate {
  const d = tarihtenDate(t);
  d.setDate(d.getDate() + gunSayisi);
  return isoTarih(d);
}

/** Ay ekler; hedef ayda o gün yoksa ayın son gününe yuvarlar (31 Ocak + 1 ay = 28/29 Şubat). */
export function ayEkle(t: ISODate, aySayisi: number): ISODate {
  const [y, m, g] = t.split('-').map(Number);
  const hedefAyIndex = m - 1 + aySayisi;
  const yil = y + Math.floor(hedefAyIndex / 12);
  const ay = ((hedefAyIndex % 12) + 12) % 12;
  const aySonGunu = new Date(yil, ay + 1, 0).getDate();
  return `${yil}-${pad(ay + 1)}-${pad(Math.min(g, aySonGunu))}`;
}

/** 1 = Pazartesi ... 7 = Pazar */
export function haftaninGunu(t: ISODate): Gun {
  const js = tarihtenDate(t).getDay(); // 0 = Pazar
  return (js === 0 ? 7 : js) as Gun;
}

/** Verilen tarihin bulunduğu haftanın pazartesisi */
export function haftaBasi(t: ISODate): ISODate {
  return gunEkle(t, 1 - haftaninGunu(t));
}

export function gunFarki(a: ISODate, b: ISODate): number {
  return Math.round((tarihtenDate(b).getTime() - tarihtenDate(a).getTime()) / 86400000);
}

export function tarihAraligi(baslangic: ISODate, bitis: ISODate): ISODate[] {
  const sonuc: ISODate[] = [];
  for (let t = baslangic; t <= bitis; t = gunEkle(t, 1)) sonuc.push(t);
  return sonuc;
}

export const GUN_ADLARI: Record<Gun, string> = {
  1: 'Pazartesi',
  2: 'Salı',
  3: 'Çarşamba',
  4: 'Perşembe',
  5: 'Cuma',
  6: 'Cumartesi',
  7: 'Pazar',
};

export const GUN_KISA: Record<Gun, string> = {
  1: 'Pzt',
  2: 'Sal',
  3: 'Çar',
  4: 'Per',
  5: 'Cum',
  6: 'Cmt',
  7: 'Paz',
};

export const AY_ADLARI = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

/** '2026-12-12' -> '12 Aralık Cumartesi' */
export function uzunTarih(t: ISODate, yilGoster = false): string {
  const [y, m, g] = t.split('-').map(Number);
  const yil = yilGoster ? ` ${y}` : '';
  return `${g} ${AY_ADLARI[m - 1]}${yil} ${GUN_ADLARI[haftaninGunu(t)]}`;
}

/** '2026-12-12' -> '12 Aralık' (yıl farklıysa yıl da eklenir) */
export function kisaTarih(t: ISODate, referans: ISODate = bugun()): string {
  const [y, m, g] = t.split('-').map(Number);
  const yil = referans.slice(0, 4) !== String(y) ? ` ${y}` : '';
  return `${g} ${AY_ADLARI[m - 1]}${yil}`;
}

/** '1 Ocak – 3 Ocak'; tek günse yalnızca '1 Ocak' */
export function aralikYazi(bas: ISODate, bit: ISODate, referans: ISODate = bugun()): string {
  return bas === bit ? kisaTarih(bas, referans) : `${kisaTarih(bas, referans)} – ${kisaTarih(bit, referans)}`;
}

/** '2026-12' -> 'Aralık 2026' */
export function ayAdi(ayAnahtari: string): string {
  const [y, m] = ayAnahtari.split('-').map(Number);
  return `${AY_ADLARI[m - 1]} ${y}`;
}

/** Bugün / Yarın / Dün ya da kısa tarih */
export function goreceliGun(t: ISODate, referans: ISODate = bugun()): string {
  const fark = gunFarki(referans, t);
  if (fark === 0) return 'Bugün';
  if (fark === 1) return 'Yarın';
  if (fark === -1) return 'Dün';
  return `${kisaTarih(t, referans)} ${GUN_ADLARI[haftaninGunu(t)]}`;
}

export function dakikaya(saat: HHMM): number {
  const [h, m] = saat.split(':').map(Number);
  return h * 60 + m;
}

export function saate(dakika: number): HHMM {
  const d = ((dakika % 1440) + 1440) % 1440;
  return `${pad(Math.floor(d / 60))}:${pad(d % 60)}`;
}

export function bitisSaati(saat: HHMM, sureDk: number): HHMM {
  return saate(dakikaya(saat) + sureDk);
}

/** 90 -> '1,5 saat', 60 -> '1 saat', 45 -> '45 dakika', 75 -> '1 saat 15 dakika' */
export function sureYazi(sureDk: number): string {
  if (sureDk < 60) return `${sureDk} dakika`;
  if (sureDk % 30 === 0) {
    const saat = sureDk / 60;
    return `${String(saat).replace('.', ',')} saat`;
  }
  const s = Math.floor(sureDk / 60);
  const d = sureDk % 60;
  return `${s} saat ${d} dakika`;
}

/** Toplam dakikayı saat olarak yazar: 780 -> '13 saat', 810 -> '13,5 saat' */
export function toplamSaatYazi(dakika: number): string {
  const saat = Math.round((dakika / 60) * 10) / 10;
  return `${String(saat).replace('.', ',')} saat`;
}

export function simdikiDakika(simdi: Date = new Date()): number {
  return simdi.getHours() * 60 + simdi.getMinutes();
}

export function ayAnahtari(t: ISODate): string {
  return t.slice(0, 7);
}
