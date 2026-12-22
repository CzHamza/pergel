import type { Veri } from '../domain/types';
import { onayIste } from '../components/Onay';
import { islemler, islemOncesiYedek, useDepo } from '../store/depo';
import { goc, veriDogrula } from '../store/goc';
import { git } from './rota';
import { YEDEK_DOSYA_ONEKI } from './uygulama';

export function veriOzeti(v: Veri): string {
  return `${v.ogrenciler.length} öğrenci, ${v.odemeler.length} ödeme, ${v.denemeler.length} deneme`;
}

/** Yedek dosyasının içini onay alarak yükler. Sorun varsa gösterilecek yazıyı, yoksa (ya da vazgeçilirse) null döner. */
export async function yedektenYukle(metin: string): Promise<string | null> {
  try {
    const ham: unknown = JSON.parse(metin);
    const hata = veriDogrula(ham);
    if (hata) return hata;
    const yeni = goc(ham);
    const { veri } = useDepo.getState();
    const evet = await onayIste({
      baslik: 'Yedek geri yüklensin mi?',
      metin: veri.ogrenciler.length
        ? `Yedekte ${veriOzeti(yeni)} var. Şu anki bilgilerin (${veriOzeti(veri)}) yerine bunlar gelecek. Şu anki bilgilerin bir kopyası telefonda saklanacak.`
        : `Yedekte ${veriOzeti(yeni)} var.`,
      evet: 'Evet, geri yükle',
    });
    if (!evet) return null;
    if (veri.ogrenciler.length) islemOncesiYedek(veri, '(geri yüklemeden önce)');
    islemler.tumVeriyiDegistir(yeni, 'Yedek geri yüklendi');
    git('/bugun', { degistir: true });
    return null;
  } catch {
    return `Dosya okunamadı. Lütfen "${YEDEK_DOSYA_ONEKI}" ile başlayan dosyayı seçin.`;
  }
}
