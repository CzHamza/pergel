import type { OdemeYontemi } from './types';
import { tutarOku } from '../lib/para';

export const ODEME_YONTEMLERI: Record<OdemeYontemi, string> = {
  nakit: 'Nakit',
  havale: 'Havale / EFT',
  diger: 'Diğer',
};

/** Ödeme formundaki tutar geçerli mi? Sorun yoksa null */
export function odemeTutariHatasi(metin: string): string | null {
  if (!metin.trim()) return 'Tutarı yazın';
  const t = tutarOku(metin);
  if (t === null) return 'Tutarı yalnızca rakamla yazın, ör. 1500';
  return t > 0 ? null : 'Tutar sıfırdan büyük olmalı';
}
