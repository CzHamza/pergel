const bicim = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });

/** 12500 -> '12.500 TL' (yaşlı kullanıcılar "TL"yi ₺ simgesinden daha rahat okuyor) */
export function tl(tutar: number): string {
  return `${bicim.format(Math.round(tutar * 100) / 100)} TL`;
}

/** Kullanıcının yazdığı tutarı sayıya çevirir: '1.500', '1500', '1500,50', '1.500 TL' */
export function tutarOku(metin: string): number | null {
  const temiz = metin.replace(/[^\d.,]/g, '');
  if (!temiz) return null;
  let normal: string;
  if (temiz.includes(',')) {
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

/** Kutuya yazılacak tutar: 10500 -> '10.500' (TL'siz, binlik noktalı; tutarOku geri okuyabilir) */
export function tutarYaz(tutar: number): string {
  return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.round(tutar));
}
