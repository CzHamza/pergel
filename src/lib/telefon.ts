/**
 * Türkiye telefon numarasını WhatsApp'ın istediği biçime çevirir: 905321234567
 * Kabul edilen girişler: '0532 123 45 67', '+90 532 123 45 67', '532-123-4567', '00905321234567'
 * Geçersizse null döner.
 */
export function waNumarasi(girdi: string | undefined): string | null {
  if (!girdi) return null;
  let rakam = girdi.replace(/\D/g, '');
  if (rakam.startsWith('00')) rakam = rakam.slice(2);
  // '+90 0532 ...' gibi hem ülke kodu hem sıfırla yazılmış
  if (rakam.length === 13 && rakam.startsWith('900')) rakam = `90${rakam.slice(3)}`;
  if (rakam.length === 10 && rakam.startsWith('5')) rakam = `90${rakam}`;
  else if (rakam.length === 11 && rakam.startsWith('0')) rakam = `90${rakam.slice(1)}`;
  if (rakam.length === 12 && rakam.startsWith('90')) return rakam;
  // Yurt dışı numaraları: ülke koduyla yazılmışsa olduğu gibi kabul et
  if (girdi.trim().startsWith('+') && rakam.length >= 8 && rakam.length <= 15) return rakam;
  return null;
}

/** WhatsApp sohbet bağlantısı */
export function whatsappLinki(telefon: string | undefined, mesaj: string): string | null {
  const numara = waNumarasi(telefon);
  if (!numara) return null;
  return `https://wa.me/${numara}?text=${encodeURIComponent(mesaj)}`;
}

/** Telefonla arama bağlantısı */
export function aramaLinki(telefon: string | undefined): string | null {
  const numara = waNumarasi(telefon);
  if (!numara) return null;
  return `tel:+${numara}`;
}

/** Ekranda gösterim: 905321234567 -> 0532 123 45 67 */
export function telefonGoster(girdi: string | undefined): string {
  const numara = waNumarasi(girdi);
  if (!numara || !numara.startsWith('90') || numara.length !== 12) return girdi ?? '';
  const n = numara.slice(2);
  return `0${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8, 10)}`;
}
