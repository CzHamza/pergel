import type { Ogrenci } from './types';
import { waNumarasi } from '../lib/telefon';

export function sinifYazi(o: Pick<Ogrenci, 'sinif'>): string {
  if (o.sinif === 'mezun') return 'Mezun';
  if (o.sinif === 'diger') return 'Diğer';
  return `${o.sinif}. sınıf`;
}

export interface Iletisim {
  telefon: string;
  /** Mesaj veliye mi gidiyor, öğrencinin kendisine mi? */
  kime: 'veli' | 'ogrenci';
  /** Düğme yazıları için: "Veliye" / "Öğrenciye" */
  kimeYazi: string;
}

/** WhatsApp mesajının gideceği numara: önce veli, yoksa (ya da geçersizse) öğrenci */
export function iletisim(o: Ogrenci): Iletisim | null {
  if (o.veliTelefon && waNumarasi(o.veliTelefon)) return { telefon: o.veliTelefon, kime: 'veli', kimeYazi: 'Veliye' };
  if (o.telefon && waNumarasi(o.telefon)) return { telefon: o.telefon, kime: 'ogrenci', kimeYazi: 'Öğrenciye' };
  return null;
}

/** "Örneklerle dene" ile gelen uydurma öğrenci mi? */
export const ornekMi = (ogrenciId: string) => ogrenciId.startsWith('ornek-');
