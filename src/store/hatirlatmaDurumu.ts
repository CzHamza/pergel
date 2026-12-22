import { create } from 'zustand';
import type { DersOlayi } from '../domain/program';

/** Telefonun hatırlatmalara izin durumu ve bildirimden açılacak ders (yalnızca Android uygulaması) */
export interface HatirlatmaDurumu {
  /** Durum telefondan öğrenildi mi? Öğrenilene kadar uyarı gösterilmez. */
  hazir: boolean;
  /** Bildirim izni */
  izin: boolean;
  /** Tam zamanında alarm izni; yoksa hatırlatma gecikebilir */
  kesin: boolean;
  /** Telefon uygulamanın arka planda çalışmasını kısıtlamış */
  kisitli: boolean;
  /** Hatırlatmalar telefona kurulamadı */
  hata: boolean;
  /** Bildirime dokununca açılacak ders penceresi */
  acilacakDers: { olay: DersOlayi; adim: 'ana' | 'yapilmadi' } | null;
}

export const useHatirlatmaDurumu = create<HatirlatmaDurumu>(() => ({
  hazir: false,
  izin: false,
  kesin: false,
  kisitli: false,
  hata: false,
  acilacakDers: null,
}));
