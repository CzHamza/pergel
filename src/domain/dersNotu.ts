import type { DersKaydi, DersTuru, HHMM, ISODate, OdevDurumu, Veri } from './types';
import { konuAdi } from './konular';
import { tatilMi } from './program';

export const ODEV_DURUM_ADLARI: Record<OdevDurumu, string> = {
  yapti: 'Yapmış',
  yarim: 'Yarım',
  yapmadi: 'Yapmamış',
};

/** Derste işlenen konu: listeden seçilenler ve varsa ayrıntısı. 'Türev: zincir kuralı' */
export function konuYazi(k: Pick<DersKaydi, 'konu' | 'konular'> | undefined): string | undefined {
  if (!k) return undefined;
  return [k.konular?.map(konuAdi).join(', '), k.konu].filter(Boolean).join(': ') || undefined;
}

/**
 * Bu dersten önce yapılan ve konusu ya da ödevi yazılmış son ders ("geçen derste ne yaptık?").
 * Ders ile koçluk görüşmesi birbirine karışmaz.
 */
export function oncekiNotluDers(
  veri: Veri,
  ders: { ogrenciId: string; tarih: ISODate; saat: HHMM; tur: DersTuru },
  bugunT: ISODate,
): DersKaydi | undefined {
  const sira = (d: { tarih: ISODate; saat: HHMM }) => `${d.tarih} ${d.saat}`;
  let son: DersKaydi | undefined;
  for (const d of veri.dersler) {
    if (d.ogrenciId !== ders.ogrenciId || d.tur !== ders.tur) continue;
    if (!konuYazi(d) && !d.odev) continue;
    // Geçmişte kalmış ama işaretlenmemiş dersin konusu yazıldıysa o ders yapılmıştır (tatil günü değilse)
    const yapildi = d.durum === 'yapildi' || (d.durum === 'planli' && d.tarih < bugunT && (d.ekDers || !tatilMi(veri, d.tarih)));
    if (!yapildi || sira(d) >= sira(ders)) continue;
    if (!son || sira(d) > sira(son)) son = d;
  }
  return son;
}

export interface DersNotu {
  /** Seçilen konular ve bu derste bitip bitmedikleri */
  konular: { anahtar: string; bitti: boolean }[];
  konu: string;
  odev: string;
  not: string;
}

/**
 * Ders notunu yazar ve seçilen konuları konu takibine işler: biten konu "Bitti",
 * süren konu "Çalışıyoruz" olur. "Tekrar lazım" denmiş konu, bitene kadar öyle kalır.
 */
export function dersNotunuYaz(
  veri: Veri,
  ogrenciId: string,
  n: DersNotu,
  kaydiYaz: (v: Veri, p: Partial<DersKaydi>) => Veri,
): Veri {
  const odev = n.odev.trim() || undefined;
  const yeni = kaydiYaz(veri, {
    konular: n.konular.length ? n.konular.map((k) => k.anahtar) : undefined,
    konu: n.konu.trim() || undefined,
    odev,
    not: n.not.trim() || undefined,
    // Ödev silindiyse "yapmış / yapmamış" işareti de kalkar
    ...(odev ? {} : { odevDurumu: undefined }),
  });
  if (!n.konular.length) return yeni;
  const durumlar = { ...(veri.konuDurumlari[ogrenciId] ?? {}) };
  for (const k of n.konular) {
    if (k.bitti) durumlar[k.anahtar] = 'tamam';
    else if (durumlar[k.anahtar] !== 'tekrar') durumlar[k.anahtar] = 'calisiliyor';
  }
  return { ...yeni, konuDurumlari: { ...veri.konuDurumlari, [ogrenciId]: durumlar } };
}
