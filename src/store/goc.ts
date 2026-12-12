import type { Veri } from '../domain/types';
import { UYGULAMA_ADI, YEDEK_DOSYA_ONEKI } from '../lib/uygulama';

/** Veri biçimi değiştikçe artırılır; eski yedekler `goc` ile güncel biçime taşınır. */
export const GUNCEL_SURUM = 1;

/** 2027-YKS: TYT 19 Haziran 2027 Cumartesi (ÖSYM takvimi, Aralık 2026) */
export const VARSAYILAN_SINAV_TARIHI = '2027-06-19';

/** Dışarıdan gelen (yedek dosyası) verinin temel yapısını kontrol eder. Sorun yoksa null. */
export function veriDogrula(v: unknown): string | null {
  if (!v || typeof v !== 'object') return `Dosya okunamadı. Bu bir ${UYGULAMA_ADI} yedeği değil.`;
  const x = v as Partial<Veri>;
  if (!Array.isArray(x.ogrenciler) || !Array.isArray(x.program) || !x.ayarlar) {
    return `Bu dosya bir ${UYGULAMA_ADI} yedeği değil. Lütfen "${YEDEK_DOSYA_ONEKI}" ile başlayan dosyayı seçin.`;
  }
  if (typeof x.surum === 'number' && x.surum > GUNCEL_SURUM) {
    return 'Bu yedek uygulamanın daha yeni bir sürümüyle alınmış. Uygulamayı güncelleyip tekrar deneyin.';
  }
  return null;
}

/** Eksik alanları tamamlar ve eski sürümleri günceller. */
export function goc(ham: unknown): Veri {
  const x = (ham ?? {}) as Partial<Veri>;
  return {
    surum: GUNCEL_SURUM,
    ayarlar: {
      ogretmenAdi: '',
      yaziBoyutu: 'buyuk',
      otomatikYapildi: true,
      ilkKurulumTamam: false,
      sinavTarihi: VARSAYILAN_SINAV_TARIHI,
      ...(x.ayarlar ?? {}),
    },
    ogrenciler: x.ogrenciler ?? [],
    program: x.program ?? [],
    dersler: x.dersler ?? [],
    odemeler: x.odemeler ?? [],
    denemeler: x.denemeler ?? [],
    gorusmeler: x.gorusmeler ?? [],
    hedefler: x.hedefler ?? [],
    tatiller: x.tatiller ?? [],
    konuDurumlari: x.konuDurumlari ?? {},
  };
}
