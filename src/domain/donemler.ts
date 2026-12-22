import type { DersKaydi, ISODate, Kocluk, KoclukDonemi, Ogrenci, ProgramSatiri, Ucret, Veri } from './types';
import { olayAnahtari, satirGecerliMi } from './program';
import { ayEkle, gunEkle } from '../lib/tarih';

/*
 * Zamana yayılan ücret kuralları ve programdaki değişiklikler.
 *
 * Bütün tarih aralıkları "bas dahil, son hariç" okunur: [bas, son).
 * Böylece "12 Aralık'tan itibaren yeni ücret" demek, eski ücretin son = 12 Aralık
 * olması demektir ve iki dönem arasında ne boşluk ne çakışma kalır.
 */

// ---------- Ücret dönemleri ----------

export interface UcretDonemi {
  bas: ISODate;
  /** Yoksa hâlâ geçerli */
  son?: ISODate;
  ucret: Ucret;
}

/** Öğrencinin ücret dönemleri, eskiden yeniye; sonuncusu şu anki ücret */
export function ucretDonemleri(o: Ogrenci): UcretDonemi[] {
  const gecmis = [...(o.ucretGecmisi ?? [])].sort((a, b) => a.bitti.localeCompare(b.bitti));
  const sonuc: UcretDonemi[] = [];
  let bas = o.baslangic;
  for (const g of gecmis) {
    if (g.bitti <= bas) continue; // başlangıçtan önce bitmiş kayıt: hükmü yok
    sonuc.push({ bas, son: g.bitti, ucret: g.ucret });
    bas = g.bitti;
  }
  sonuc.push({ bas, ucret: o.ucret });
  return sonuc;
}

/** O gün geçerli olan dönemin sırası (başlangıçtan önceki günler ilk döneme sayılır) */
export function ucretDonemiSirasi(donemler: UcretDonemi[], tarih: ISODate): number {
  const i = donemler.findIndex((d) => !d.son || tarih < d.son);
  return i < 0 ? donemler.length - 1 : i;
}

export function ucretTarihte(o: Ogrenci, tarih: ISODate): Ucret {
  const d = ucretDonemleri(o);
  return d[ucretDonemiSirasi(d, tarih)].ucret;
}

export const ayniUcret = (a: Ucret, b: Ucret) =>
  a.tip === b.tip && a.tutar === b.tutar && (a.tip !== 'paket' || (a.paketDersSayisi ?? 4) === (b.paketDersSayisi ?? 4));

/**
 * Ücreti `gecerlilik` gününden itibaren değiştirir. O günden önceki dersler ve aylar
 * eski ücretle hesaplanmaya devam eder. Tarih öğrencinin başlangıcından önceyse
 * (ya da başlangıç günüyse) bu bir düzeltmedir: geçmiş tutulmaz.
 */
export function ucretDegisikligi(o: Ogrenci, yeni: Ucret, gecerlilik: ISODate): Pick<Ogrenci, 'ucret' | 'ucretGecmisi'> {
  if (ayniUcret(o.ucret, yeni)) return { ucret: o.ucret, ucretGecmisi: o.ucretGecmisi };
  const gecmis = ucretDonemleri(o)
    .filter((d) => d.bas < gecerlilik)
    .map((d) => ({ bitti: d.son && d.son < gecerlilik ? d.son : gecerlilik, ucret: d.ucret }));
  return { ucret: yeni, ucretGecmisi: gecmis.length ? gecmis : undefined };
}

// ---------- Aylık ücretler ----------

export interface Dilim {
  bas: ISODate;
  son?: ISODate;
  tutar: number;
}

export interface Kesinti {
  bas: ISODate;
  son?: ISODate;
}

/** Ücretin işlemediği aralıklar: ara verdiği dönemler ve ayrıldıysa ayrıldığı günden sonrası */
export function ogrenciKesintileri(o: Ogrenci): Kesinti[] {
  const k: Kesinti[] = (o.araVermeler ?? []).map((a) => ({ bas: a.ayrilis, son: a.donus }));
  if (o.ayrilisTarihi) k.push({ bas: o.ayrilisTarihi });
  return k;
}

function kes(parcalar: Dilim[], k: Kesinti): Dilim[] {
  const sonuc: Dilim[] = [];
  for (const p of parcalar) {
    const kesismez = (p.son !== undefined && p.son <= k.bas) || (k.son !== undefined && k.son <= p.bas);
    if (kesismez) {
      sonuc.push(p);
      continue;
    }
    if (p.bas < k.bas) sonuc.push({ ...p, son: k.bas });
    if (k.son !== undefined && (p.son === undefined || k.son < p.son)) sonuc.push({ ...p, bas: k.son });
  }
  return sonuc;
}

/**
 * Aylık işleyen ücretlerin tarihleri ve tutarları.
 * Kesintisiz devam eden dilimler tek bir "koşu" sayılır ve ilk dilimin başladığı günün
 * ayın aynı gününde işler (ücret değişse de ayın günü kaymaz). Ara verip dönülünce
 * sayım dönüş gününden yeniden başlar.
 */
export function aylikTahakkuklar(dilimler: Dilim[], kesintiler: Kesinti[], sonGun: ISODate): { tarih: ISODate; tutar: number }[] {
  let parcalar = dilimler.filter((d) => d.son === undefined || d.bas < d.son);
  for (const k of kesintiler) parcalar = kes(parcalar, k);
  parcalar.sort((a, b) => a.bas.localeCompare(b.bas));

  const sonuc: { tarih: ISODate; tutar: number }[] = [];
  let i = 0;
  while (i < parcalar.length) {
    let j = i;
    while (j + 1 < parcalar.length && parcalar[j].son !== undefined && parcalar[j].son === parcalar[j + 1].bas) j++;
    const kosu = parcalar.slice(i, j + 1);
    const capa = kosu[0].bas;
    const kosuSonu = kosu[kosu.length - 1].son;
    for (let n = 0; n <= 600; n++) {
      const t = ayEkle(capa, n);
      if (t > sonGun || (kosuSonu !== undefined && t >= kosuSonu)) break;
      const p = kosu.find((x) => x.bas <= t && (x.son === undefined || t < x.son));
      if (p && p.tutar > 0) sonuc.push({ tarih: t, tutar: p.tutar });
    }
    i = j + 1;
  }
  return sonuc;
}

/** Aylık sabit ücretin geçerli olduğu dilimler */
export function aylikUcretDilimleri(o: Ogrenci): Dilim[] {
  return ucretDonemleri(o)
    .filter((d) => d.ucret.tip === 'aylik')
    .map((d) => ({ bas: d.bas, son: d.son, tutar: d.ucret.tutar }));
}

/** Koçluk ücretinin geçerli olduğu dilimler (kapanmış dönemler + şu anki) */
export function koclukDilimleri(k: Kocluk | undefined): Dilim[] {
  if (!k) return [];
  const d: Dilim[] = (k.gecmis ?? []).map((g) => ({ bas: g.bas, son: g.bitti, tutar: g.aylikUcret }));
  if (k.aktif) d.push({ bas: k.baslangic, tutar: k.aylikUcret });
  return d;
}

// ---------- Koçluk açma / kapama ----------

/**
 * Formdan gelen koçluk bilgisini uygular. Kapatınca geçmiş koçluk ücretleri hesapta kalır;
 * ücret değişince yeni ücret `tarih` gününden itibaren işler; yeniden açınca sayım
 * seçilen günden başlar.
 */
export function koclukGuncellemesi(
  eski: Kocluk | undefined,
  yeni: Omit<Kocluk, 'gecmis'>,
  tarih: ISODate,
): Kocluk | undefined {
  if (!eski) return yeni.aktif ? { ...yeni } : undefined;
  const gecmis = [...(eski.gecmis ?? [])];
  const sonBitis = gecmis.map((g) => g.bitti).sort().at(-1);
  const kapat = () => {
    if (eski.baslangic < tarih) gecmis.push({ bas: eski.baslangic, bitti: tarih, aylikUcret: eski.aylikUcret });
  };

  if (eski.aktif && !yeni.aktif) {
    kapat();
    return { ...eski, ...yeni, aylikUcret: eski.aylikUcret, baslangic: eski.baslangic, aktif: false, gecmis };
  }
  if (!eski.aktif && yeni.aktif) {
    // Eski dönemle çakışmasın
    const bas = sonBitis && yeni.baslangic < sonBitis ? sonBitis : yeni.baslangic;
    return { ...eski, ...yeni, baslangic: bas, gecmis };
  }
  if (eski.aktif && yeni.aktif && eski.aylikUcret !== yeni.aylikUcret && eski.baslangic < tarih) {
    kapat();
    return { ...eski, ...yeni, baslangic: tarih, gecmis };
  }
  return { ...eski, ...yeni, baslangic: eski.baslangic, gecmis: gecmis.length ? gecmis : undefined };
}

// ---------- Ayrılma / geri dönme ----------

export function geriDonus(o: Ogrenci, tarih: ISODate): Pick<Ogrenci, 'ayrilisTarihi' | 'araVermeler'> {
  if (!o.ayrilisTarihi) return { ayrilisTarihi: undefined, araVermeler: o.araVermeler };
  const araVermeler = [...(o.araVermeler ?? [])];
  if (o.ayrilisTarihi < tarih) araVermeler.push({ ayrilis: o.ayrilisTarihi, donus: tarih });
  return { ayrilisTarihi: undefined, araVermeler: araVermeler.length ? araVermeler : undefined };
}

/** Öğrenci ayrılınca o gün kapanan haftalık ders saatleri (geri dönerse yeniden açılabilir) */
export function ayrilincaKapananSaatler(v: Veri, id: string): ProgramSatiri[] {
  const ayrilis = v.ogrenciler.find((o) => o.id === id)?.ayrilisTarihi;
  return ayrilis ? v.program.filter((s) => s.ogrenciId === id && s.bitis === ayrilis && s.baslangic <= ayrilis) : [];
}

/** Ayrılan öğrenci geri döner; istenirse ayrılırken kapanan ders saatleri dönüş gününden itibaren yeniden başlar */
export function ogrenciyiGeriDondur(v: Veri, id: string, tarih: ISODate, saatleriAc: boolean, yeniId: () => string): Veri {
  const o = v.ogrenciler.find((x) => x.id === id);
  if (!o?.ayrilisTarihi) return v;
  let program = v.program;
  if (saatleriAc) {
    const kapanan = ayrilincaKapananSaatler(v, id);
    const idler = new Set(kapanan.map((s) => s.id));
    // Aynı gün geri alındıysa eski satır sürer; araya gün girdiyse geçmiş bozulmasın diye yeni satır açılır
    program =
      tarih <= gunEkle(o.ayrilisTarihi, 1)
        ? v.program.map((s) => (idler.has(s.id) ? { ...s, bitis: undefined } : s))
        : [...v.program, ...kapanan.map((s) => ({ ...s, id: yeniId(), baslangic: tarih, bitis: undefined }))];
  }
  return { ...v, program, ogrenciler: v.ogrenciler.map((x) => (x.id === id ? { ...x, ...geriDonus(x, tarih) } : x)) };
}

// ---------- Öğrenci bilgilerini düzenleme ----------

/**
 * Öğrenci formunu kaydeder ve programı buna uydurur:
 * - Başlangıç günü düzeltildiyse o gün başlayan ders saatleri ve koçluk da yeni güne taşınır.
 * - Koçluk kapatıldıysa haftalık koçluk görüşme saatleri `bugunT` gününden itibaren kalkar.
 */
export function ogrenciyiDuzenle(v: Veri, id: string, p: Partial<Ogrenci>, bugunT: ISODate): Veri {
  const eski = v.ogrenciler.find((o) => o.id === id);
  if (!eski) return v;
  let yeni: Ogrenci = { ...eski, ...p };
  let sonuc = v;
  if (yeni.baslangic !== eski.baslangic) {
    sonuc = programBaslangiciniTasi(sonuc, id, eski.baslangic, yeni.baslangic);
    yeni = { ...yeni, kocluk: koclukBaslangiciniTasi(eski, yeni) };
  }
  if (eski.kocluk?.aktif && !yeni.kocluk?.aktif) {
    for (const s of sonuc.program.filter((x) => x.ogrenciId === id && x.tur === 'kocluk')) {
      sonuc = programSatiriniKaldir(sonuc, s.id, bugunT);
    }
  }
  return { ...sonuc, ogrenciler: sonuc.ogrenciler.map((o) => (o.id === id ? yeni : o)) };
}

function programBaslangiciniTasi(v: Veri, ogrenciId: string, eskiBas: ISODate, yeniBas: ISODate): Veri {
  const tasinan = new Set(v.program.filter((s) => s.ogrenciId === ogrenciId && s.baslangic === eskiBas).map((s) => s.id));
  if (!tasinan.size) return v;
  return {
    ...v,
    program: v.program.map((s) => (tasinan.has(s.id) ? { ...s, baslangic: yeniBas } : s)),
    // Yeni başlangıçtan önce elle işaretlenmiş dersler tek seferlik ders olarak kalır
    dersler: v.dersler.map((d) =>
      d.programId && tasinan.has(d.programId) && !d.ekDers && d.tarih < yeniBas && d.durum !== 'planli' ? { ...d, ekDers: true } : d,
    ),
  };
}

/** Koçluk öğrenciyle aynı gün başlamışsa (yanlış girilen) başlangıç günü birlikte düzelir */
function koclukBaslangiciniTasi(eski: Ogrenci, yeni: Ogrenci): Kocluk | undefined {
  const k = yeni.kocluk;
  if (!k || !eski.kocluk) return k;
  const eskiBas = eski.baslangic;
  const yeniBas = yeni.baslangic;
  const gecmis: KoclukDonemi[] | undefined = k.gecmis
    ?.map((g) => (g.bas === eskiBas ? { ...g, bas: yeniBas } : g))
    .filter((g) => g.bas < g.bitti);
  const simdiki = eski.kocluk.aktif && eski.kocluk.baslangic === eskiBas && k.baslangic === eskiBas;
  return { ...k, baslangic: simdiki ? yeniBas : k.baslangic, gecmis: gecmis?.length ? gecmis : undefined };
}

// ---------- Program satırı değişiklikleri ----------

/**
 * Bir program satırının `gecerlilik` gününden sonraki kayıtlı derslerini yeni satıra taşır.
 * - Yeni satırda o gün ders varsa kayıt oraya geçer (yapıldı, not vb. korunur).
 * - Yoksa ve ders işaretlenmişse (yapıldı, iptal, ertelendi) tek seferlik ders olarak kalır;
 *   böylece yapılmış bir ders ya da ücreti kaybolmaz.
 */
export function kayitlariTasi(dersler: DersKaydi[], eskiId: string, hedef: ProgramSatiri | null, gecerlilik: ISODate): DersKaydi[] {
  const yeniIdler = new Map<string, string>();
  let sonuc = dersler.map((d) => {
    if (d.programId !== eskiId || d.ekDers || d.tarih < gecerlilik) return d;
    if (hedef && satirGecerliMi(hedef, d.tarih)) {
      const id = olayAnahtari(hedef.id, d.tarih);
      if (id !== d.id) yeniIdler.set(d.id, id);
      const planli = d.durum === 'planli';
      return { ...d, id, programId: hedef.id, tur: hedef.tur, ...(planli ? { saat: hedef.saat, sureDk: hedef.sureDk } : {}) };
    }
    if (d.durum !== 'planli') return { ...d, ekDers: true };
    return d;
  });
  if (yeniIdler.size) {
    const cevir = (id?: string) => (id && yeniIdler.get(id)) || id;
    sonuc = sonuc.map((d) =>
      (d.telafiDersId && yeniIdler.has(d.telafiDersId)) || (d.yerineGectigiDersId && yeniIdler.has(d.yerineGectigiDersId))
        ? { ...d, telafiDersId: cevir(d.telafiDersId), yerineGectigiDersId: cevir(d.yerineGectigiDersId) }
        : d,
    );
  }
  return sonuc;
}

/**
 * Haftalık ders saatini `gecerlilik` gününden itibaren değiştirir. Daha önce kullanılmış
 * bir satırsa eski satır bir gün önce kapanır, yeni satır o gün başlar.
 */
export function programSatiriniDegistir(
  v: Veri,
  id: string,
  yeni: Pick<ProgramSatiri, 'gun' | 'saat' | 'sureDk' | 'tur'>,
  gecerlilik: ISODate,
  yeniId: string,
): Veri {
  const eski = v.program.find((s) => s.id === id);
  if (!eski) return v;
  // Seçilen günden önce zaten bitmiş satır: değişecek bir ders yok (bitmiş satır geri açılmaz)
  if (eski.bitis && eski.bitis < gecerlilik) return v;
  let hedef: ProgramSatiri;
  let program: ProgramSatiri[];
  if (eski.baslangic >= gecerlilik) {
    hedef = { ...eski, ...yeni };
    program = v.program.map((s) => (s.id === id ? hedef : s));
  } else {
    // Yeni satır eski satırın bitişini (varsa) devralır; eski satırın bitişi hiç uzamaz
    hedef = { ...eski, ...yeni, id: yeniId, baslangic: gecerlilik };
    program = [...v.program.map((s) => (s.id === id ? { ...s, bitis: gunEkle(gecerlilik, -1) } : s)), hedef];
  }
  return { ...v, program, dersler: kayitlariTasi(v.dersler, id, hedef, gecerlilik) };
}

/** Haftalık ders saatini `tarih` gününden itibaren kaldırır; işaretlenmiş dersler korunur */
export function programSatiriniKaldir(v: Veri, id: string, tarih: ISODate): Veri {
  const s = v.program.find((x) => x.id === id);
  if (!s) return v;
  if (s.bitis && s.bitis < tarih) return v;
  const program =
    s.baslangic >= tarih
      ? v.program.filter((x) => x.id !== id)
      : v.program.map((x) => (x.id === id ? { ...x, bitis: gunEkle(tarih, -1) } : x));
  return { ...v, program, dersler: kayitlariTasi(v.dersler, id, null, tarih) };
}
