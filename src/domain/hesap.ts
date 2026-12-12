import type { ISODate, Ogrenci, Ucret, Veri } from './types';
import { aylikTahakkuklar, aylikUcretDilimleri, koclukDilimleri, ogrenciKesintileri, ucretDonemiSirasi, ucretDonemleri, ucretTarihte } from './donemler';
import { dersOlaylari, iptalMi, type DersOlayi } from './program';
import { ayAdi, ayAnahtari, ayEkle, kisaTarih, toplamSaatYazi } from '../lib/tarih';
import { tl } from '../lib/para';

export type HesapSatirTuru = 'ders' | 'aylik' | 'paket' | 'kocluk' | 'odeme';

export interface HesapSatiri {
  tarih: ISODate;
  aciklama: string;
  /** Öğrencinin borcuna eklenen */
  borc: number;
  /** Öğrencinin yaptığı ödeme */
  alacak: number;
  tur: HesapSatirTuru;
}

export interface PaketDurumu {
  boyut: number;
  paketSayisi: number;
  /** Mevcut paketten kalan ders */
  kalan: number;
  /** Mevcut pakette yapılan ders */
  kullanilan: number;
}

export interface OgrenciHesabi {
  ogrenciId: string;
  toplamTahakkuk: number;
  toplamOdeme: number;
  /** > 0 ise öğrencinin borcu var; < 0 ise fazla (peşin) ödeme var */
  bakiye: number;
  satirlar: HesapSatiri[];
  paket?: PaketDurumu;
  sonOdeme?: ISODate;
}

/** Ücretlendirilen ders mi? (koçluk görüşmeleri aylık koçluk ücretine dahildir) */
export function ucretliDersMi(o: DersOlayi): boolean {
  if (o.tur !== 'ders') return false;
  if (o.durum === 'yapildi') return true;
  if (iptalMi(o) && o.kayit?.ucretli) return true;
  return false;
}

/** Bir dersin ücreti. Tarih verilirse o gün geçerli olan ücretle hesaplanır. */
export function dersUcreti(ogrenci: Ogrenci, sureDk: number, tarih?: ISODate): number {
  return ucretleDersUcreti(tarih ? ucretTarihte(ogrenci, tarih) : ogrenci.ucret, sureDk);
}

function ucretleDersUcreti(u: Ucret, sureDk: number): number {
  if (u.tip === 'saatlik') return Math.round(((u.tutar * sureDk) / 60) * 100) / 100;
  if (u.tip === 'ders_basi') return u.tutar;
  return 0;
}

/** Başlangıçtan itibaren her ay aynı gün işlenen aylık ücret tarihleri (bitiş dahil) */
export function aylikTahakkukTarihleri(baslangic: ISODate, bitis: ISODate): ISODate[] {
  return aylikTahakkuklar([{ bas: baslangic, tutar: 1 }], [], bitis).map((x) => x.tarih);
}

export function ogrenciHesabi(veri: Veri, ogrenciId: string, bugunT: ISODate): OgrenciHesabi {
  const ogrenci = veri.ogrenciler.find((o) => o.id === ogrenciId);
  const bos: OgrenciHesabi = {
    ogrenciId,
    toplamTahakkuk: 0,
    toplamOdeme: 0,
    bakiye: 0,
    satirlar: [],
  };
  if (!ogrenci) return bos;

  const sonGun =
    ogrenci.ayrilisTarihi && ogrenci.ayrilisTarihi < bugunT ? ogrenci.ayrilisTarihi : bugunT;
  const satirlar: HesapSatiri[] = [];
  const ilkGun = enErkenTarih(veri, ogrenci);
  const kesintiler = ogrenciKesintileri(ogrenci);

  const dersler =
    ilkGun <= sonGun
      ? dersOlaylari(veri, ilkGun, sonGun, bugunT).filter(
          (o) => o.ogrenciId === ogrenciId && ucretliDersMi(o),
        )
      : [];

  // Her ders, yapıldığı gün geçerli olan ücretle hesaplanır (ücret sonradan değişse de)
  const donemler = ucretDonemleri(ogrenci);
  const dersBasina: DersOlayi[] = [];
  /** Paket koşusu: art arda gelen paket dönemleri; anahtar koşunun ilk döneminin sırası */
  const paketKosulari = new Map<number, DersOlayi[]>();
  const kosuBasi = (i: number) => {
    while (i > 0 && donemler[i - 1].ucret.tip === 'paket') i--;
    return i;
  };
  for (const d of dersler) {
    const i = ucretDonemiSirasi(donemler, d.tarih);
    const tip = donemler[i].ucret.tip;
    if (tip === 'saatlik' || tip === 'ders_basi') dersBasina.push(d);
    else if (tip === 'paket') {
      const k = kosuBasi(i);
      paketKosulari.set(k, [...(paketKosulari.get(k) ?? []), d]);
    }
  }

  // Ders başı / saatlik: ay ay grupla: "Aralık 2026: 6 ders (9 saat)"
  const aylar = new Map<string, DersOlayi[]>();
  for (const d of dersBasina) {
    const ay = ayAnahtari(d.tarih);
    aylar.set(ay, [...(aylar.get(ay) ?? []), d]);
  }
  for (const [ay, liste] of aylar) {
    const toplam = liste.reduce((t, d) => t + dersUcreti(ogrenci, d.sureDk, d.tarih), 0);
    const dakika = liste.reduce((t, d) => t + d.sureDk, 0);
    satirlar.push({
      tarih: liste[liste.length - 1].tarih,
      aciklama: `${ayAdi(ay)}: ${liste.length} ders (${toplamSaatYazi(dakika)})`,
      borc: toplam,
      alacak: 0,
      tur: 'ders',
    });
  }

  // Aylık sabit ücret
  for (const a of aylikTahakkuklar(aylikUcretDilimleri(ogrenci), kesintiler, sonGun)) {
    satirlar.push({
      tarih: a.tarih,
      aciklama: `${ayAdi(ayAnahtari(a.tarih))} aylık ders ücreti`,
      borc: a.tutar,
      alacak: 0,
      tur: 'aylik',
    });
  }

  // Paket: koşunun ilk paketi koşunun başladığı gün, sonrakiler paketi açan derste işlenir
  let paket: PaketDurumu | undefined;
  let paketNo = 0;
  const kosuSiralari = donemler
    .map((d, i) => (d.ucret.tip === 'paket' && kosuBasi(i) === i ? i : -1))
    .filter((i) => i >= 0);
  const sonDonem = donemler.length - 1;
  for (const k of kosuSiralari) {
    const liste = paketKosulari.get(k) ?? [];
    const ilk = liste[0]?.tarih && liste[0].tarih < donemler[k].bas ? liste[0].tarih : donemler[k].bas;
    if (ilk > sonGun) continue;
    let boyut = 0;
    let kullanilan = 0;
    let sayi = 0;
    const paketAc = (tarih: ISODate) => {
      const u = ucretTarihte(ogrenci, tarih);
      boyut = Math.max(1, u.paketDersSayisi ?? 4);
      kullanilan = 0;
      sayi++;
      paketNo++;
      satirlar.push({ tarih, aciklama: `${paketNo}. paket (${boyut} ders)`, borc: u.tutar, alacak: 0, tur: 'paket' });
    };
    paketAc(ilk);
    for (const d of liste) {
      if (kullanilan >= boyut) paketAc(d.tarih);
      kullanilan++;
    }
    // Şu anki ücret paketse ve bu koşu hâlâ sürüyorsa paket durumu gösterilir
    if (donemler[sonDonem].ucret.tip === 'paket' && kosuBasi(sonDonem) === k) {
      paket = { boyut, paketSayisi: sayi, kullanilan, kalan: boyut - kullanilan };
    }
  }
  if (!paket && ogrenci.ucret.tip === 'paket') {
    paket = { boyut: Math.max(1, ogrenci.ucret.paketDersSayisi ?? 4), paketSayisi: 0, kullanilan: 0, kalan: 0 };
  }

  // Koçluk ücreti (kapatılmış dönemler dahil)
  for (const a of aylikTahakkuklar(koclukDilimleri(ogrenci.kocluk), kesintiler, sonGun)) {
    satirlar.push({
      tarih: a.tarih,
      aciklama: `${ayAdi(ayAnahtari(a.tarih))} koçluk ücreti`,
      borc: a.tutar,
      alacak: 0,
      tur: 'kocluk',
    });
  }

  const odemeler = veri.odemeler.filter((o) => o.ogrenciId === ogrenciId);
  for (const o of odemeler) {
    satirlar.push({
      tarih: o.tarih,
      aciklama: `Ödeme alındı (${o.yontem === 'nakit' ? 'nakit' : o.yontem === 'havale' ? 'havale/EFT' : 'diğer'})${o.not ? `: ${o.not}` : ''}`,
      borc: 0,
      alacak: o.tutar,
      tur: 'odeme',
    });
  }

  // Aynı gündeki satırlarda önce ücret, sonra ödeme (sıralama kararlı kalsın)
  satirlar.sort((a, b) =>
    a.tarih === b.tarih ? Number(a.tur === 'odeme') - Number(b.tur === 'odeme') : a.tarih.localeCompare(b.tarih),
  );

  const toplamTahakkuk = satirlar.reduce((t, s) => t + s.borc, 0);
  const toplamOdeme = satirlar.reduce((t, s) => t + s.alacak, 0);
  const sonOdeme = odemeler.map((o) => o.tarih).sort().at(-1);
  return {
    ogrenciId,
    toplamTahakkuk: yuvarla(toplamTahakkuk),
    toplamOdeme: yuvarla(toplamOdeme),
    bakiye: yuvarla(toplamTahakkuk - toplamOdeme),
    satirlar,
    paket,
    sonOdeme,
  };
}

const yuvarla = (x: number) => Math.round(x * 100) / 100;

function enErkenTarih(veri: Veri, ogrenci: Ogrenci): ISODate {
  const adaylar = [
    ogrenci.baslangic,
    ...veri.program.filter((s) => s.ogrenciId === ogrenci.id).map((s) => s.baslangic),
    ...veri.dersler.filter((d) => d.ogrenciId === ogrenci.id).map((d) => d.tarih),
  ];
  return adaylar.sort()[0];
}

/** Tüm aktif öğrencilerin hesapları, borcu en çok olan başta */
export function tumHesaplar(veri: Veri, bugunT: ISODate): OgrenciHesabi[] {
  return veri.ogrenciler
    .map((o) => ogrenciHesabi(veri, o.id, bugunT))
    .filter((h) => {
      const o = veri.ogrenciler.find((x) => x.id === h.ogrenciId)!;
      return !o.ayrilisTarihi || Math.abs(h.bakiye) > 0.009;
    })
    .sort((a, b) => b.bakiye - a.bakiye);
}

// ---------- Aylık rapor ----------

export interface AylikOgrenciOzeti {
  ogrenciId: string;
  dersSayisi: number;
  dersDakika: number;
  koclukSayisi: number;
  iptalSayisi: number;
  tahakkuk: number;
  odeme: number;
}

export interface AylikRapor {
  ay: string;
  dersSayisi: number;
  dersDakika: number;
  koclukSayisi: number;
  koclukDakika: number;
  iptalSayisi: number;
  tahakkuk: number;
  tahsilat: number;
  ogrenciler: AylikOgrenciOzeti[];
}

/** ay: 'YYYY-MM' */
export function aylikRapor(veri: Veri, ay: string, bugunT: ISODate): AylikRapor {
  const bas = `${ay}-01`;
  const sonrakiAy = ayEkle(bas, 1);
  const ayinSonu = gunOnce(sonrakiAy);
  const bitis = ayinSonu < bugunT ? ayinSonu : bugunT;
  const olaylar = bas <= bitis ? dersOlaylari(veri, bas, bitis, bugunT) : [];

  const ozetler = new Map<string, AylikOgrenciOzeti>();
  const ozet = (id: string) => {
    let o = ozetler.get(id);
    if (!o) {
      o = {
        ogrenciId: id,
        dersSayisi: 0,
        dersDakika: 0,
        koclukSayisi: 0,
        iptalSayisi: 0,
        tahakkuk: 0,
        odeme: 0,
      };
      ozetler.set(id, o);
    }
    return o;
  };

  for (const o of olaylar) {
    if (o.durum === 'yapildi') {
      if (o.tur === 'ders') {
        ozet(o.ogrenciId).dersSayisi++;
        ozet(o.ogrenciId).dersDakika += o.sureDk;
      } else {
        ozet(o.ogrenciId).koclukSayisi++;
      }
    } else if (iptalMi(o) && o.durum !== 'tatil') {
      ozet(o.ogrenciId).iptalSayisi++;
    }
  }

  for (const ogr of veri.ogrenciler) {
    const h = ogrenciHesabi(veri, ogr.id, bugunT);
    const tahakkuk = h.satirlar
      .filter((s) => s.borc > 0 && ayAnahtari(s.tarih) === ay)
      .reduce((t, s) => t + s.borc, 0);
    const odeme = h.satirlar
      .filter((s) => s.alacak > 0 && ayAnahtari(s.tarih) === ay)
      .reduce((t, s) => t + s.alacak, 0);
    if (tahakkuk || odeme) {
      ozet(ogr.id).tahakkuk = yuvarla(tahakkuk);
      ozet(ogr.id).odeme = yuvarla(odeme);
    }
  }

  const liste = [...ozetler.values()];
  const koclukDakika = olaylar
    .filter((o) => o.durum === 'yapildi' && o.tur === 'kocluk')
    .reduce((t, o) => t + o.sureDk, 0);
  return {
    ay,
    dersSayisi: liste.reduce((t, o) => t + o.dersSayisi, 0),
    dersDakika: liste.reduce((t, o) => t + o.dersDakika, 0),
    koclukSayisi: liste.reduce((t, o) => t + o.koclukSayisi, 0),
    koclukDakika,
    iptalSayisi: liste.reduce((t, o) => t + o.iptalSayisi, 0),
    tahakkuk: yuvarla(liste.reduce((t, o) => t + o.tahakkuk, 0)),
    tahsilat: yuvarla(liste.reduce((t, o) => t + o.odeme, 0)),
    ogrenciler: liste.sort((a, b) => b.dersDakika - a.dersDakika),
  };
}

function gunOnce(t: ISODate): ISODate {
  const [y, m, g] = t.split('-').map(Number);
  const d = new Date(y, m - 1, g - 1, 12);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Son n ayın anahtarları, en eskiden yeniye: ['2026-07', ..., '2026-12'] */
export function sonAylar(bugunT: ISODate, n: number): string[] {
  const aylar: string[] = [];
  for (let i = n - 1; i >= 0; i--) aylar.push(ayAnahtari(ayEkle(`${bugunT.slice(0, 7)}-01`, -i)));
  return aylar;
}

/** Ödeme hatırlatma metni için kısa borç açıklaması */
export function borcOzeti(h: OgrenciHesabi): string {
  if (h.bakiye <= 0) return 'Borcu yok';
  return `${tl(h.bakiye)} borcu var`;
}

export function sonOdemeYazi(h: OgrenciHesabi, bugunT: ISODate): string {
  return h.sonOdeme ? `Son ödeme: ${kisaTarih(h.sonOdeme, bugunT)}` : 'Henüz ödeme yok';
}
