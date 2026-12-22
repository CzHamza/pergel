const bicim = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });

/** 12500 -> '12.500 TL' (yaşlı kullanıcılar "TL"yi ₺ simgesinden daha rahat okuyor) */
export function tl(tutar: number): string {
  // `+ 0`: eksi sıfır "-0 TL" diye yazılmasın
  return `${bicim.format(Math.round(tutar * 100) / 100 + 0)} TL`;
}

/** Kullanıcının yazdığı tutarı sayıya çevirir: '1.500', '1500', '1500,50', '1.500 TL' */
export function tutarOku(metin: string): number | null {
  const temiz = metin.replace(/[^\d.,]/g, '');
  if (!temiz) return null;
  let normal: string;
  if (/^[1-9]\d{0,2}(,\d{3})+$/.test(temiz)) {
    // 1,500 -> virgülle yazılmış binlik (kuruş üç haneli olmaz)
    normal = temiz.replace(/,/g, '');
  } else if (temiz.includes(',')) {
    // Türkçe yazım: nokta binlik, virgül ondalık
    normal = temiz.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(temiz)) {
    // 1.500 ya da 12.500.000 -> binlik ayırıcı
    normal = temiz.replace(/\./g, '');
  } else {
    normal = temiz;
  }
  const sayi = Number(normal);
  return Number.isFinite(sayi) ? sayi : null;
}

/** Kutuya yazılacak tutar: 10500 -> '10.500', 562.5 -> '562,5' (TL'siz; tutarOku geri okuyabilir) */
export function tutarYaz(tutar: number): string {
  return bicim.format(Math.round(tutar * 100) / 100 + 0);
}
