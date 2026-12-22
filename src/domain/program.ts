import type {
  DersDurumu,
  DersKaydi,
  DersTuru,
  Gun,
  HHMM,
  ISODate,
  Ogrenci,
  ProgramSatiri,
  Veri,
} from './types';
import { dakikaya, gunEkle, haftaninGunu, saate, tarihAraligi } from '../lib/tarih';

/** Takvimde görünen tek bir ders (programdan üretilmiş ya da kaydedilmiş) */
export interface DersOlayi {
  /** Kayıt id'si; kayıt yoksa `${programId}@${tarih}` */
  anahtar: string;
  ogrenciId: string;
  programId?: string;
  tarih: ISODate;
  saat: HHMM;
  sureDk: number;
  tur: DersTuru;
  /** Geçerli durum (otomatik çıkarım dahil) */
  durum: DersDurumu;
  /** Durum, öğretmen işaretlemeden otomatik mi belirlendi? */
  otomatik: boolean;
  kayit?: DersKaydi;
}

export const olayAnahtari = (programId: string, tarih: ISODate) => `${programId}@${tarih}`;

export function ogrenciAktifMi(ogrenci: Ogrenci | undefined, tarih: ISODate): boolean {
  if (!ogrenci) return false;
  if (ogrenci.ayrilisTarihi && tarih > ogrenci.ayrilisTarihi) return false;
  // Ara verdiği dönem: ayrıldığı gün son dersi olabilir, döndüğü gün yeniden başlar
  if (ogrenci.araVermeler?.some((a) => tarih > a.ayrilis && tarih < a.donus)) return false;
  return true;
}

export function satirGecerliMi(satir: ProgramSatiri, tarih: ISODate): boolean {
  if (tarih < satir.baslangic) return false;
  if (satir.bitis && tarih > satir.bitis) return false;
  return haftaninGunu(tarih) === satir.gun;
}

/**
 * Geçerli durumu hesaplar. Kayıt yoksa ya da 'planli' ise:
 * - gün geçmişse ve otomatik onay açıksa 'yapildi' sayılır,
 * - aksi halde 'planli' kalır.
 */
function etkinDurum(
  kayit: DersKaydi | undefined,
  tarih: ISODate,
  bugunT: ISODate,
  otomatikYapildi: boolean,
  tatilde = false,
): { durum: DersDurumu; otomatik: boolean } {
  const kayitDurumu = kayit?.durum ?? 'planli';
  if (kayitDurumu !== 'planli') return { durum: kayitDurumu, otomatik: false };
  if (tatilde) return { durum: 'tatil', otomatik: true };
  if (otomatikYapildi && tarih < bugunT) return { durum: 'yapildi', otomatik: true };
  return { durum: 'planli', otomatik: false };
}

export const tatilMi = (veri: Veri, tarih: ISODate) => veri.tatiller.some((x) => x.bas <= tarih && tarih <= x.bit);

/** Bir tarih aralığındaki tüm dersler (saat sırasıyla) */
export function dersOlaylari(
  veri: Veri,
  baslangic: ISODate,
  bitis: ISODate,
  bugunT: ISODate,
): DersOlayi[] {
  const ogrenciMap = new Map(veri.ogrenciler.map((o) => [o.id, o]));
  const kayitMap = new Map(veri.dersler.map((d) => [d.id, d]));
  const sonuc: DersOlayi[] = [];
  const otomatik = veri.ayarlar.otomatikYapildi;
  // Aynı öğrencinin aynı gün aynı saatte iki dersi olamaz: o saate alınmış bir ek/telafi
  // dersi varsa programdan gelen (henüz işaretlenmemiş) ders tekrar gösterilmez ve ücretlenmez.
  const ekDersSaatleri = new Set(
    veri.dersler
      .filter((d) => d.ekDers && (d.durum === 'planli' || d.durum === 'yapildi'))
      .map((d) => `${d.ogrenciId}@${d.tarih}@${d.saat}`),
  );

  for (const tarih of tarihAraligi(baslangic, bitis)) {
    const tatil = tatilMi(veri, tarih);
    for (const satir of veri.program) {
      if (!satirGecerliMi(satir, tarih)) continue;
      const ogrenci = ogrenciMap.get(satir.ogrenciId);
      if (!ogrenciAktifMi(ogrenci, tarih)) continue;
      const anahtar = olayAnahtari(satir.id, tarih);
      const kayit = kayitMap.get(anahtar);
      if (!kayit && ekDersSaatleri.has(`${satir.ogrenciId}@${tarih}@${satir.saat}`)) continue;
      const { durum, otomatik: oto } = etkinDurum(kayit, tarih, bugunT, otomatik, tatil);
      sonuc.push({
        anahtar,
        ogrenciId: satir.ogrenciId,
        programId: satir.id,
        tarih,
        saat: kayit?.saat ?? satir.saat,
        sureDk: kayit?.sureDk ?? satir.sureDk,
        tur: satir.tur,
        durum,
        otomatik: oto,
        kayit,
      });
    }
  }

  // Programda olmayan (ek / telafi / ertelenmiş) dersler
  for (const kayit of veri.dersler) {
    if (!kayit.ekDers) continue;
    if (kayit.tarih < baslangic || kayit.tarih > bitis) continue;
    if (!ogrenciAktifMi(ogrenciMap.get(kayit.ogrenciId), kayit.tarih)) continue;
    const { durum, otomatik: oto } = etkinDurum(kayit, kayit.tarih, bugunT, otomatik);
    sonuc.push({
      anahtar: kayit.id,
      ogrenciId: kayit.ogrenciId,
      tarih: kayit.tarih,
      saat: kayit.saat,
      sureDk: kayit.sureDk,
      tur: kayit.tur,
      durum,
      otomatik: oto,
      kayit,
    });
  }

  return sonuc.sort((a, b) =>
    a.tarih === b.tarih ? a.saat.localeCompare(b.saat) : a.tarih.localeCompare(b.tarih),
  );
}

export function gununDersleri(veri: Veri, tarih: ISODate, bugunT: ISODate): DersOlayi[] {
  return dersOlaylari(veri, tarih, tarih, bugunT);
}

/** İptal/ertelenmiş olsa bile takvimde görünmeye devam eden ama sayılmayan dersler */
export const iptalMi = (o: Pick<DersOlayi, 'durum'>) =>
  o.durum === 'ogrenci_iptal' || o.durum === 'ogretmen_iptal' || o.durum === 'ertelendi' || o.durum === 'tatil';

// ---------- Çakışma kontrolü ----------

export interface Cakisma {
  ogrenciId: string;
  saat: HHMM;
  sureDk: number;
}

const kesisir = (aBas: number, aSure: number, bBas: number, bSure: number) =>
  aBas < bBas + bSure && bBas < aBas + aSure;

/**
 * Yeni bir haftalık ders saati, mevcut programla çakışıyor mu?
 * `haricId` düzenlenen satırın kendisi.
 */
export function programCakismasi(
  veri: Veri,
  gun: Gun,
  saat: HHMM,
  sureDk: number,
  gecerlilikTarihi: ISODate,
  haricId?: string,
): Cakisma[] {
  const bas = dakikaya(saat);
  return veri.program
    .filter(
      (s) =>
        s.id !== haricId &&
        s.gun === gun &&
        (!s.bitis || s.bitis >= gecerlilikTarihi) &&
        ogrenciAktifMi(
          veri.ogrenciler.find((o) => o.id === s.ogrenciId),
          gecerlilikTarihi,
        ) &&
        kesisir(bas, sureDk, dakikaya(s.saat), s.sureDk),
    )
    .map((s) => ({ ogrenciId: s.ogrenciId, saat: s.saat, sureDk: s.sureDk }));
}

/** Belirli bir günde tek seferlik ders eklerken çakışma */
export function gunCakismasi(
  veri: Veri,
  tarih: ISODate,
  saat: HHMM,
  sureDk: number,
  bugunT: ISODate,
  haricAnahtar?: string,
): Cakisma[] {
  const bas = dakikaya(saat);
  return gununDersleri(veri, tarih, bugunT)
    .filter(
      (o) =>
        o.anahtar !== haricAnahtar &&
        !iptalMi(o) &&
        kesisir(bas, sureDk, dakikaya(o.saat), o.sureDk),
    )
    .map((o) => ({ ogrenciId: o.ogrenciId, saat: o.saat, sureDk: o.sureDk }));
}

// ---------- Boş saatler ----------

export interface CalismaAraligi {
  bas: HHMM;
  bit: HHMM;
}

export const VARSAYILAN_CALISMA: Record<Gun, CalismaAraligi | null> = {
  1: { bas: '16:00', bit: '21:00' },
  2: { bas: '16:00', bit: '21:00' },
  3: { bas: '16:00', bit: '21:00' },
  4: { bas: '16:00', bit: '21:00' },
  5: { bas: '16:00', bit: '21:00' },
  6: { bas: '10:00', bit: '19:00' },
  7: { bas: '10:00', bit: '19:00' },
};

/**
 * Bir haftanın her günü için, en az `enAzDk` uzunluğundaki boş aralıklar.
 * Tatil günleri boş sayılmaz. `simdiDk` verilirse bugünün geçmiş saatleri gösterilmez.
 */
export function bosSaatler(
  veri: Veri,
  haftaPazartesi: ISODate,
  bugunT: ISODate,
  calisma: Record<Gun, CalismaAraligi | null> = VARSAYILAN_CALISMA,
  enAzDk = 60,
  simdiDk = 0,
): { gun: Gun; tarih: ISODate; araliklar: CalismaAraligi[] }[] {
  const sonuc: { gun: Gun; tarih: ISODate; araliklar: CalismaAraligi[] }[] = [];
  for (let i = 0; i < 7; i++) {
    const tarih = gunEkle(haftaPazartesi, i);
    const gun = haftaninGunu(tarih);
    const aralik = calisma[gun];
    if (!aralik || tatilMi(veri, tarih)) {
      sonuc.push({ gun, tarih, araliklar: [] });
      continue;
    }
    const doluluk = gununDersleri(veri, tarih, bugunT)
      .filter((o) => !iptalMi(o))
      .map((o) => [dakikaya(o.saat), dakikaya(o.saat) + o.sureDk] as const)
      .sort((a, b) => a[0] - b[0]);
    const araliklar: CalismaAraligi[] = [];
    const son = dakikaya(aralik.bit);
    // Bugün için: şimdiden sonraki ilk çeyrek saatten başla
    const enErken = tarih === bugunT ? Math.ceil(simdiDk / 15) * 15 : 0;
    let imlec = Math.max(dakikaya(aralik.bas), enErken);
    for (const [b, e] of doluluk) {
      // Çalışma saatinden sonraki ders aralığı uzatmaz
      const bit = Math.min(b, son);
      if (bit - imlec >= enAzDk) araliklar.push({ bas: saate(imlec), bit: saate(bit) });
      imlec = Math.max(imlec, e);
    }
    if (son - imlec >= enAzDk) araliklar.push({ bas: saate(imlec), bit: saate(son) });
    sonuc.push({ gun, tarih, araliklar });
  }
  return sonuc;
}

// ---------- Telafi ----------

/** Telafisi bekleyen (telafi: 'gerekli' ve telafi dersi henüz yapılmamış) dersler */
export function telafiBekleyenler(veri: Veri): DersKaydi[] {
  const kayitMap = new Map(veri.dersler.map((d) => [d.id, d]));
  return veri.dersler
    .filter((d) => {
      if (d.telafi !== 'gerekli') return false;
      if (!d.telafiDersId) return true;
      const t = kayitMap.get(d.telafiDersId);
      if (!t) return true;
      // Telafi dersi de iptal olduysa: onun için telafi kararı verildiyse takip artık onun üzerinden
      // yürür (yoksa aynı ders listede iki kez görünür), verilmediyse asıl ders bekler.
      return (t.durum === 'ogretmen_iptal' || t.durum === 'ogrenci_iptal') && !t.telafi;
    })
    .filter((d) => veri.ogrenciler.some((o) => o.id === d.ogrenciId && !o.ayrilisTarihi))
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
}

/** Öğrencinin haftalık programını okunur yazar: 'Salı 17:00, Perşembe 18:30' */
export function aktifProgram(veri: Veri, ogrenciId: string, tarih: ISODate): ProgramSatiri[] {
  return veri.program
    .filter((s) => s.ogrenciId === ogrenciId && (!s.bitis || s.bitis >= tarih))
    .sort((a, b) => (a.gun === b.gun ? a.saat.localeCompare(b.saat) : a.gun - b.gun));
}

/** Haftalık toplam (planlanan) dakika: ders ve koçluk ayrı */
export function haftalikYuk(veri: Veri, tarih: ISODate): { ders: number; kocluk: number } {
  const sonuc = { ders: 0, kocluk: 0 };
  for (const s of veri.program) {
    if (s.baslangic > tarih || (s.bitis && s.bitis < tarih)) continue;
    const o = veri.ogrenciler.find((x) => x.id === s.ogrenciId);
    if (!ogrenciAktifMi(o, tarih)) continue;
    sonuc[s.tur] += s.sureDk;
  }
  return sonuc;
}
