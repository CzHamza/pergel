import { ANDROID, yerel } from './yerel';

/**
 * Dosya paylaşma / indirme. Telefonda "Paylaş" menüsünü açar (WhatsApp, Drive, e-posta...),
 * desteklenmiyorsa dosyayı indirir.
 */
export async function dosyaPaylas(p: { dosyaAdi: string; icerik: BlobPart; tur: string; baslik: string; metin?: string }): Promise<'paylasildi' | 'indirildi' | 'vazgecildi'> {
  if (ANDROID) return (await yerel()).paylas(p);
  const dosya = new File([p.icerik], p.dosyaAdi, { type: p.tur });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [dosya] }) && nav.share) {
    try {
      await nav.share({ files: [dosya], title: p.baslik, text: p.metin });
      return 'paylasildi';
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'vazgecildi';
      // paylaşım başarısızsa indirmeye düş
    }
  }
  dosyaIndir(p.dosyaAdi, p.icerik, p.tur);
  return 'indirildi';
}

export function dosyaIndir(dosyaAdi: string, icerik: BlobPart, tur: string) {
  // Uygulama içinde tarayıcı indirmesi yok: nereye kaydedileceğini paylaşma listesinde kullanıcı seçer
  if (ANDROID) return void yerel().then((y) => y.paylas({ dosyaAdi, icerik, tur, baslik: dosyaAdi }));
  const blob = new Blob([icerik], { type: tur });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dosyaAdi;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function dosyaOku(dosya: File): Promise<string> {
  return new Promise((coz, reddet) => {
    const r = new FileReader();
    r.onload = () => coz(String(r.result ?? ''));
    r.onerror = () => reddet(r.error);
    r.readAsText(dosya, 'utf-8');
  });
}

/** WhatsApp'ı açar (telefonda uygulama, bilgisayarda WhatsApp Web) */
export function whatsappAc(link: string) {
  window.open(link, '_blank', 'noopener');
}

/** Numara belirtmeden WhatsApp'ta paylaş (kişiyi kullanıcı seçer) */
export function whatsappMetinPaylas(metin: string) {
  window.open(`https://wa.me/?text=${encodeURIComponent(metin)}`, '_blank', 'noopener');
}

/** Sayfayı yazdırır / PDF yapar. PDF'in dosya adı sayfa başlığından gelir. */
export function yazdir(baslik: string) {
  if (ANDROID) return void yerel().then((y) => y.yazdir(baslik));
  const eski = document.title;
  document.title = baslik;
  // Android'de print() hemen döner; başlık yazdırma bitince eski hâline alınır
  window.addEventListener('afterprint', () => (document.title = eski), { once: true });
  window.print();
}

/** Tarayıcıdan verinin kalıcı saklanmasını ister (Android Chrome'da silinmeye karşı koruma) */
export async function kaliciDepolamaIste(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    if (navigator.storage?.persist) return await navigator.storage.persist();
  } catch {
    /* desteklenmiyor */
  }
  return false;
}
