import { create } from 'zustand';
import type {
  Ayarlar,
  Deneme,
  DersKaydi,
  Gorusme,
  HaftalikHedef,
  KonuDurumu,
  Tatil,
  Odeme,
  OdevDurumu,
  Ogrenci,
  ProgramSatiri,
  Veri,
} from '../domain/types';
import { yeniId } from '../lib/id';
import { bugun } from '../lib/tarih';
import { olayAnahtari, type DersOlayi } from '../domain/program';
import { ogrenciyiDuzenle, ogrenciyiGeriDondur, programSatiriniDegistir, programSatiriniKaldir } from '../domain/donemler';
import { dersNotunuYaz, ODEV_DURUM_ADLARI, type DersNotu } from '../domain/dersNotu';
import { goc, GUNCEL_SURUM, VARSAYILAN_SINAV_TARIHI, veriDogrula } from './goc';

export const DEPO_ANAHTARI = 'pergel:veri';
const YEDEK_ONEKI = 'pergel:otomatik-yedek:';
/** Okunamayan veri silinmez, burada saklanır (elle kurtarılabilsin) */
const BOZUK_ANAHTARI = 'pergel:okunamayan-veri';
const SAKLANACAK_OTOMATIK_YEDEK = 7;

export function bosVeri(): Veri {
  return {
    surum: GUNCEL_SURUM,
    ayarlar: {
      ogretmenAdi: '',
      yaziBoyutu: 'buyuk',
      otomatikYapildi: true,
      ilkKurulumTamam: false,
      sinavTarihi: VARSAYILAN_SINAV_TARIHI,
    },
    ogrenciler: [],
    program: [],
    dersler: [],
    odemeler: [],
    denemeler: [],
    gorusmeler: [],
    hedefler: [],
    tatiller: [],
    konuDurumlari: {},
    raporNotlari: {},
  };
}

// ---------- Kalıcı saklama ----------

export function oku(): Veri {
  let ham: string | null = null;
  try {
    ham = localStorage.getItem(DEPO_ANAHTARI);
    if (!ham) return bosVeri();
    const v: unknown = JSON.parse(ham);
    if (!v || !Array.isArray((v as Partial<Veri>).ogrenciler)) throw new Error('Kayıtlı veri beklenen biçimde değil');
    return goc(v);
  } catch (e) {
    console.error('Veri okunamadı', e);
    // Sonraki kayıt bozuk verinin üzerine yazacak: önce bir kopyasını ayır
    try {
      if (ham) localStorage.setItem(BOZUK_ANAHTARI, ham);
    } catch {
      /* yer yoksa atlanır */
    }
    // En son otomatik yedeği dene
    const yedekler = otomatikYedekler();
    for (const y of yedekler) {
      const v = otomatikYedekOku(y.tarih);
      if (v) return v;
    }
    return bosVeri();
  }
}

let kayitHatasi: ((mesaj: string) => void) | null = null;
export function kayitHatasiDinle(f: (mesaj: string) => void) {
  kayitHatasi = f;
}

function yaz(veri: Veri) {
  try {
    localStorage.setItem(DEPO_ANAHTARI, JSON.stringify(veri));
  } catch (e) {
    console.error('Kaydedilemedi', e);
    // Yer açmak için en eski otomatik yedekleri sil, tekrar dene
    for (const y of otomatikYedekler().reverse()) {
      localStorage.removeItem(YEDEK_ONEKI + y.tarih);
      try {
        localStorage.setItem(DEPO_ANAHTARI, JSON.stringify(veri));
        return;
      } catch {
        /* devam */
      }
    }
    kayitHatasi?.('Bilgiler telefona kaydedilemedi. Lütfen Ayarlar sayfasından yedek alın.');
  }
}

/** Her gün ilk açılışta verinin bir kopyasını telefonda saklar (son 7 gün). */
export function gunlukOtomatikYedek(veri: Veri, tarih = bugun()) {
  try {
    if (!veri.ogrenciler.length) return;
    const anahtar = YEDEK_ONEKI + tarih;
    if (localStorage.getItem(anahtar)) return;
    localStorage.setItem(anahtar, JSON.stringify(veri));
    const eskiler = otomatikYedekler().slice(SAKLANACAK_OTOMATIK_YEDEK);
    for (const e of eskiler) localStorage.removeItem(YEDEK_ONEKI + e.tarih);
  } catch {
    /* yer yoksa otomatik yedek atlanır */
  }
}

/** Riskli bir işlemden önce (ör. yedekten geri yükleme) verinin kopyasını saklar */
export function islemOncesiYedek(veri: Veri, etiket: string) {
  try {
    localStorage.setItem(`${YEDEK_ONEKI}${bugun()} ${etiket}`, JSON.stringify(veri));
  } catch {
    /* yer yoksa atlanır */
  }
}

/** En yeniden eskiye otomatik yedekler */
export function otomatikYedekler(): { tarih: string; ogrenciSayisi: number }[] {
  const liste: { tarih: string; ogrenciSayisi: number }[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k?.startsWith(YEDEK_ONEKI)) continue;
    const tarih = k.slice(YEDEK_ONEKI.length);
    let ogrenciSayisi = 0;
    try {
      ogrenciSayisi = JSON.parse(localStorage.getItem(k) ?? '{}').ogrenciler?.length ?? 0;
    } catch {
      /* bozuk yedek */
    }
    liste.push({ tarih, ogrenciSayisi });
  }
  return liste.sort((a, b) => b.tarih.localeCompare(a.tarih));
}

export function otomatikYedekOku(tarih: string): Veri | null {
  try {
    const ham = localStorage.getItem(YEDEK_ONEKI + tarih);
    return ham ? goc(JSON.parse(ham)) : null;
  } catch {
    return null;
  }
}

// ---------- Depo ----------

interface GeriAlKaydi {
  veri: Veri;
  aciklama: string;
}

export interface DepoDurumu {
  veri: Veri;
  /** Geri alınabilecek son işlemler (en yenisi sonda) */
  gecmis: GeriAlKaydi[];
  /** Son işlem için gösterilen bildirim */
  bildirim: { id: number; mesaj: string; geriAlinabilir: boolean; tur: 'basari' | 'bilgi' | 'hata' } | null;

  degistir: (aciklama: string, f: (v: Veri) => Veri) => void;
  /** Kullanıcının işlemi olmayan kayıt (ör. son yedek tarihi): bildirim çıkmaz, geri alınanlara karışmaz */
  arkaPlandaDegistir: (f: (v: Veri) => Veri) => void;
  geriAl: () => void;
  bildir: (mesaj: string, tur?: 'basari' | 'bilgi' | 'hata') => void;
  bildirimKapat: () => void;
  veriyiDegistir: (v: Veri, aciklama: string) => void;
}

let bildirimSayac = 0;

export const useDepo = create<DepoDurumu>((set, get) => ({
  veri: oku(),
  gecmis: [],
  bildirim: null,

  degistir: (aciklama, f) => {
    const onceki = get().veri;
    const yeni = f(onceki);
    if (yeni === onceki) return;
    yaz(yeni);
    set({
      veri: yeni,
      gecmis: [...get().gecmis.slice(-19), { veri: onceki, aciklama }],
      bildirim: { id: ++bildirimSayac, mesaj: aciklama, geriAlinabilir: true, tur: 'basari' },
    });
  },

  arkaPlandaDegistir: (f) => {
    const yeni = f(get().veri);
    yaz(yeni);
    // Önceki bir işlem geri alınınca bu bilgi de eskiye dönmesin
    set({ veri: yeni, gecmis: get().gecmis.map((g) => ({ ...g, veri: f(g.veri) })) });
  },

  geriAl: () => {
    const gecmis = get().gecmis;
    const son = gecmis.at(-1);
    if (!son) return;
    yaz(son.veri);
    set({
      veri: son.veri,
      gecmis: gecmis.slice(0, -1),
      bildirim: { id: ++bildirimSayac, mesaj: `Geri alındı: ${son.aciklama}`, geriAlinabilir: false, tur: 'bilgi' },
    });
  },

  bildir: (mesaj, tur = 'bilgi') =>
    set({ bildirim: { id: ++bildirimSayac, mesaj, geriAlinabilir: false, tur } }),

  bildirimKapat: () => set({ bildirim: null }),

  veriyiDegistir: (v, aciklama) => {
    const onceki = get().veri;
    const yeni = goc(v);
    yaz(yeni);
    set({
      veri: yeni,
      gecmis: [...get().gecmis.slice(-19), { veri: onceki, aciklama }],
      bildirim: { id: ++bildirimSayac, mesaj: aciklama, geriAlinabilir: true, tur: 'basari' },
    });
  },
}));

// Başka sekmede değişiklik olursa (ör. bilgisayarda iki pencere) bu sekmeyi güncelle
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DEPO_ANAHTARI && e.newValue) {
      try {
        // Bu sekmenin geri alma geçmişi artık eski: kullanılırsa öbür sekmedeki kayıtları silerdi
        useDepo.setState({ veri: goc(JSON.parse(e.newValue)), gecmis: [], bildirim: null });
      } catch {
        /* yok say */
      }
    }
  });
}

// ---------- İşlemler ----------

const d = () => useDepo.getState().degistir;

/** Programdaki bir dersin kaydını oluşturur ya da günceller */
function dersKaydiYaz(v: Veri, olay: DersOlayi, p: Partial<DersKaydi>): Veri {
  const id = olay.kayit?.id ?? (olay.programId ? olayAnahtari(olay.programId, olay.tarih) : yeniId('d'));
  const mevcut = v.dersler.find((x) => x.id === id);
  const temel: DersKaydi = mevcut ?? {
    id,
    ogrenciId: olay.ogrenciId,
    programId: olay.programId,
    tarih: olay.tarih,
    saat: olay.saat,
    sureDk: olay.sureDk,
    tur: olay.tur,
    durum: 'planli',
  };
  const guncel = { ...temel, ...p };
  return { ...v, dersler: mevcut ? v.dersler.map((x) => (x.id === id ? guncel : x)) : [...v.dersler, guncel] };
}

/** Bir öğrenci grubunu bütün kayıtlarıyla çıkarır */
function ogrencileriCikar(v: Veri, cikar: (id: string) => boolean): Veri {
  const kalsin = (x: { ogrenciId: string }) => !cikar(x.ogrenciId);
  return {
    ...v,
    ogrenciler: v.ogrenciler.filter((o) => !cikar(o.id)),
    program: v.program.filter(kalsin),
    dersler: v.dersler.filter(kalsin),
    odemeler: v.odemeler.filter(kalsin),
    denemeler: v.denemeler.filter(kalsin),
    gorusmeler: v.gorusmeler.filter(kalsin),
    hedefler: v.hedefler.filter(kalsin),
    konuDurumlari: Object.fromEntries(Object.entries(v.konuDurumlari).filter(([id]) => !cikar(id))),
    raporNotlari: Object.fromEntries(Object.entries(v.raporNotlari).filter(([id]) => !cikar(id))),
  };
}

export const ornekMi = (ogrenciId: string) => ogrenciId.startsWith('ornek-');

export const islemler = {
  ayarlariGuncelle(p: Partial<Ayarlar>, aciklama = 'Ayarlar kaydedildi') {
    d()(aciklama, (v) => ({ ...v, ayarlar: { ...v.ayarlar, ...p } }));
  },

  /** Bildirim göstermeden ve geri alma listesine eklemeden ayar yazar */
  ayarlariSessizceYaz(p: Partial<Ayarlar>) {
    useDepo.getState().arkaPlandaDegistir((v) => ({ ...v, ayarlar: { ...v.ayarlar, ...p } }));
  },

  ogrenciEkle(o: Omit<Ogrenci, 'id' | 'olusturma'>, program: Omit<ProgramSatiri, 'id' | 'ogrenciId'>[]): string {
    const id = yeniId('o');
    d()(`${o.ad} eklendi`, (v) => ({
      ...v,
      ogrenciler: [...v.ogrenciler, { ...o, id, olusturma: new Date().toISOString() }],
      program: [...v.program, ...program.map((p) => ({ ...p, id: yeniId('p'), ogrenciId: id }))],
    }));
    return id;
  },

  /** Bilgileri kaydeder; başlangıç günü ya da koçluk değiştiyse program da uyar (bkz. domain/donemler.ts) */
  ogrenciGuncelle(id: string, p: Partial<Ogrenci>, aciklama = 'Bilgiler kaydedildi') {
    d()(aciklama, (v) => ogrenciyiDuzenle(v, id, p, bugun()));
  },

  /**
   * Öğrenci ayrıldı: geçmiş korunur, bu tarihten sonra ders ve ücret işlenmez.
   * `yapilmayacak`: ayrıldığı gün için programda duran ama artık yapılmayacak dersler; iptal edilir ki
   * gün bitince "yapıldı" sayılıp borca yazılmasın.
   */
  ogrenciAyrildi(id: string, tarih: string, yapilmayacak: DersOlayi[] = []) {
    const ad = useDepo.getState().veri.ogrenciler.find((o) => o.id === id)?.ad ?? 'Öğrenci';
    d()(`${ad} ayrılanlara taşındı`, (onceki) => {
      const v = yapilmayacak.reduce((t, olay) => dersKaydiYaz(t, olay, { durum: 'ogretmen_iptal', telafi: 'gerek_yok' }), onceki);
      return {
        ...v,
        ogrenciler: v.ogrenciler.map((o) => (o.id === id ? { ...o, ayrilisTarihi: tarih } : o)),
        program: v.program.map((s) =>
          s.ogrenciId === id && (!s.bitis || s.bitis > tarih) ? { ...s, bitis: tarih } : s,
        ),
      };
    });
  },

  /** Ayrılan öğrenci geri döndü: aradaki dönem için ücret işlenmez, sayım bugünden başlar */
  ogrenciGeriDondu(id: string, saatleriAc: boolean, tarih: string = bugun()) {
    const ad = useDepo.getState().veri.ogrenciler.find((o) => o.id === id)?.ad ?? 'Öğrenci';
    d()(`${ad} geri döndü`, (v) => ogrenciyiGeriDondur(v, id, tarih, saatleriAc, () => yeniId('p')));
  },

  /** Öğrenciyi ve tüm kayıtlarını tamamen siler */
  ogrenciSil(id: string) {
    const ad = useDepo.getState().veri.ogrenciler.find((o) => o.id === id)?.ad ?? 'Öğrenci';
    d()(`${ad} silindi`, (v) => ogrencileriCikar(v, (x) => x === id));
  },

  /** Yalnızca örnek öğrencileri siler; denerken eklenen gerçek öğrenciler ve ayarlar kalır */
  ornekleriSil() {
    d()('Örnekler silindi', (v) => ({
      ...ogrencileriCikar(v, ornekMi),
      ayarlar: { ...v.ayarlar, ornekVeri: undefined, ilkKurulumTamam: true },
    }));
  },

  // ----- Program -----

  /** Bir ya da birkaç günün ders saatini tek işlemde ekler ("Geri al" hepsini geri alır) */
  programSatirlariEkle(satirlar: Omit<ProgramSatiri, 'id'>[]) {
    d()(satirlar.length > 1 ? `${satirlar.length} ders saati eklendi` : 'Ders saati eklendi', (v) => ({
      ...v,
      program: [...v.program, ...satirlar.map((s) => ({ ...s, id: yeniId('p') }))],
    }));
  },

  /**
   * Haftalık ders saatini değiştirir. Geçmişte kullanılmış bir satırsa geçmişi bozmamak için
   * eski satır bir gün önce kapanır, yeni satır `gecerlilik` gününden başlar; o günden sonraki
   * işaretlenmiş dersler korunur (bkz. domain/donemler.ts).
   */
  programSatiriDegistir(id: string, yeni: Pick<ProgramSatiri, 'gun' | 'saat' | 'sureDk' | 'tur'>, gecerlilik: string) {
    d()('Ders saati değiştirildi', (v) => programSatiriniDegistir(v, id, yeni, gecerlilik, yeniId('p')));
  },

  /** Haftalık ders saatini kaldırır (geçmiş ve işaretlenmiş dersler korunur) */
  programSatiriKaldir(id: string, tarih: string) {
    d()('Ders saati kaldırıldı', (v) => programSatiriniKaldir(v, id, tarih));
  },

  // ----- Dersler -----

  /** Programdaki bir dersin kaydını oluşturur/günceller */
  dersKaydet(olay: DersOlayi, p: Partial<DersKaydi>, aciklama: string) {
    d()(aciklama, (v) => dersKaydiYaz(v, olay, p));
  },

  /** Konu, ödev ve notu yazar; seçilen konular aynı işlemde konu takibine de geçer */
  dersNotuKaydet(olay: DersOlayi, n: DersNotu, aciklama: string) {
    d()(aciklama, (v) => dersNotunuYaz(v, olay.ogrenciId, n, (v2, p) => dersKaydiYaz(v2, olay, p)));
  },

  /** Verilen ödevin sonraki derste nasıl geldiği; ödevin verildiği derse yazılır */
  odevDurumuYaz(dersId: string, durum: OdevDurumu, ogrenciAdi: string) {
    d()(`${ogrenciAdi}, ödev: ${ODEV_DURUM_ADLARI[durum].toLocaleLowerCase('tr-TR')}`, (v) => ({
      ...v,
      dersler: v.dersler.map((x) => (x.id === dersId ? { ...x, odevDurumu: durum } : x)),
    }));
  },

  /**
   * İptal edilmiş ya da başka güne alınmış dersi geri getirir: geçmiş ders "yapıldı", henüz
   * zamanı gelmemiş ders "planlı" olur. Yerine ayarlanan telafi dersi de aynı işlemde kalkar;
   * yoksa aynı ders iki kez ücretlenirdi.
   */
  iptaliKaldir(olay: DersOlayi, durum: 'yapildi' | 'planli', aciklama: string) {
    d()(aciklama, (v) => {
      const silinecek = new Set<string>();
      let t = olay.kayit?.telafiDersId;
      while (t && !silinecek.has(t)) {
        silinecek.add(t);
        t = v.dersler.find((x) => x.id === t)?.telafiDersId;
      }
      return dersKaydiYaz(
        { ...v, dersler: v.dersler.filter((x) => !silinecek.has(x.id)) },
        olay,
        { durum, ucretli: undefined, telafi: undefined, telafiDersId: undefined },
      );
    });
  },

  /** Programda olmayan tek seferlik (ek/telafi) ders ekler */
  ekDersEkle(k: Omit<DersKaydi, 'id' | 'ekDers'>, aciklama = 'Ders eklendi'): string {
    const id = yeniId('d');
    d()(aciklama, (v) => {
      let dersler = [...v.dersler, { ...k, id, ekDers: true }];
      // Telafi dersiyse asıl dersle bağla
      if (k.yerineGectigiDersId) {
        dersler = dersler.map((x) => (x.id === k.yerineGectigiDersId ? { ...x, telafiDersId: id } : x));
      }
      return { ...v, dersler };
    });
    return id;
  },

  /** Dersi başka güne/saate alır: asıl ders 'ertelendi' olur, yeni tarihte ek ders oluşur */
  dersErtele(olay: DersOlayi, yeniTarih: string, yeniSaat: string) {
    d()('Ders başka güne alındı', (v) => {
      const asilId = olay.kayit?.id ?? (olay.programId ? olayAnahtari(olay.programId, olay.tarih) : yeniId('d'));
      const yeniDersId = yeniId('d');
      const asilMevcut = v.dersler.find((x) => x.id === asilId);
      const asil: DersKaydi = {
        ...(asilMevcut ?? {
          id: asilId,
          ogrenciId: olay.ogrenciId,
          programId: olay.programId,
          tarih: olay.tarih,
          saat: olay.saat,
          sureDk: olay.sureDk,
          tur: olay.tur,
        }),
        durum: 'ertelendi',
        // Ertelenen dersin ücreti yeni tarihteki derste işlenir; burada ücret kalmasın
        ucretli: undefined,
        telafi: 'gerekli',
        telafiDersId: yeniDersId,
      } as DersKaydi;
      const yeni: DersKaydi = {
        id: yeniDersId,
        ogrenciId: olay.ogrenciId,
        tarih: yeniTarih,
        saat: yeniSaat,
        sureDk: olay.sureDk,
        tur: olay.tur,
        durum: 'planli',
        ekDers: true,
        yerineGectigiDersId: asilId,
      };
      const dersler = asilMevcut ? v.dersler.map((x) => (x.id === asilId ? asil : x)) : [...v.dersler, asil];
      return { ...v, dersler: [...dersler, yeni] };
    });
  },

  /** Kayıtlı bir dersin alanlarını günceller (ör. telafi gerekmiyor) */
  dersKaydiGuncelle(id: string, p: Partial<DersKaydi>, aciklama: string) {
    d()(aciklama, (v) => ({ ...v, dersler: v.dersler.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  },

  /** Ek dersi tamamen siler (programdaki dersler silinmez, iptal edilir) */
  ekDersSil(id: string) {
    d()('Ders silindi', (v) => ({
      ...v,
      dersler: v.dersler
        .filter((x) => x.id !== id)
        .map((x) => (x.telafiDersId === id ? { ...x, telafiDersId: undefined } : x)),
    }));
  },

  // ----- Ödemeler -----

  odemeEkle(o: Omit<Odeme, 'id'>, ogrenciAdi: string): string {
    const id = yeniId('od');
    d()(`${ogrenciAdi}: ödeme kaydedildi`, (v) => ({ ...v, odemeler: [...v.odemeler, { ...o, id }] }));
    return id;
  },

  odemeGuncelle(id: string, p: Partial<Odeme>) {
    d()('Ödeme güncellendi', (v) => ({ ...v, odemeler: v.odemeler.map((o) => (o.id === id ? { ...o, ...p } : o)) }));
  },

  odemeSil(id: string) {
    d()('Ödeme silindi', (v) => ({ ...v, odemeler: v.odemeler.filter((o) => o.id !== id) }));
  },

  // ----- Koçluk -----

  denemeEkle(x: Omit<Deneme, 'id'>) {
    d()('Deneme sonucu kaydedildi', (v) => ({ ...v, denemeler: [...v.denemeler, { ...x, id: yeniId('dn') }] }));
  },
  denemeGuncelle(id: string, x: Partial<Deneme>) {
    d()('Deneme güncellendi', (v) => ({ ...v, denemeler: v.denemeler.map((o) => (o.id === id ? { ...o, ...x } : o)) }));
  },
  denemeSil(id: string) {
    d()('Deneme silindi', (v) => ({ ...v, denemeler: v.denemeler.filter((o) => o.id !== id) }));
  },

  gorusmeEkle(x: Omit<Gorusme, 'id'>) {
    d()('Görüşme notu kaydedildi', (v) => ({ ...v, gorusmeler: [...v.gorusmeler, { ...x, id: yeniId('g') }] }));
  },
  gorusmeGuncelle(id: string, x: Partial<Gorusme>) {
    d()('Görüşme notu güncellendi', (v) => ({ ...v, gorusmeler: v.gorusmeler.map((o) => (o.id === id ? { ...o, ...x } : o)) }));
  },
  gorusmeSil(id: string) {
    d()('Görüşme notu silindi', (v) => ({ ...v, gorusmeler: v.gorusmeler.filter((o) => o.id !== id) }));
  },

  hedefEkle(x: Omit<HaftalikHedef, 'id'>) {
    d()('Görev eklendi', (v) => ({ ...v, hedefler: [...v.hedefler, { ...x, id: yeniId('h') }] }));
  },
  hedefGuncelle(id: string, x: Partial<HaftalikHedef>, aciklama = 'Görev güncellendi') {
    d()(aciklama, (v) => ({ ...v, hedefler: v.hedefler.map((o) => (o.id === id ? { ...o, ...x } : o)) }));
  },
  hedefSil(id: string) {
    d()('Görev silindi', (v) => ({ ...v, hedefler: v.hedefler.filter((o) => o.id !== id) }));
  },
  /** Geçen haftanın bitmemiş hedeflerini bu haftaya taşır */
  hedefleriTasi(ogrenciId: string, eskiHafta: string, yeniHafta: string) {
    d()('Bitmeyen görevler bu haftaya taşındı', (v) => {
      const tasinacak = v.hedefler.filter((h) => h.ogrenciId === ogrenciId && h.hafta === eskiHafta && !h.tamam);
      return {
        ...v,
        hedefler: [
          ...v.hedefler,
          ...tasinacak.map((h) => ({ ...h, id: yeniId('h'), hafta: yeniHafta, cozulenSoru: h.hedefSoru ? 0 : undefined })),
        ],
      };
    });
  },

  konuDurumuAyarla(ogrenciId: string, anahtar: string, durum: KonuDurumu | null, aciklama: string) {
    d()(aciklama, (v) => {
      const ogr = { ...(v.konuDurumlari[ogrenciId] ?? {}) };
      if (durum) ogr[anahtar] = durum;
      else delete ogr[anahtar];
      return { ...v, konuDurumlari: { ...v.konuDurumlari, [ogrenciId]: ogr } };
    });
  },

  /** Aylık gelişim raporundaki öğretmen notu; boş yazılırsa silinir */
  raporNotuYaz(ogrenciId: string, ay: string, metin: string) {
    d()(metin.trim() ? 'Rapor notu kaydedildi' : 'Rapor notu silindi', (v) => {
      const { [ay]: _eski, ...digerleri } = v.raporNotlari[ogrenciId] ?? {};
      const notlar = metin.trim() ? { ...digerleri, [ay]: metin.trim() } : digerleri;
      return { ...v, raporNotlari: { ...v.raporNotlari, [ogrenciId]: notlar } };
    });
  },

  // ----- Tatiller -----

  tatilEkle(t: Omit<Tatil, 'id'>) {
    d()(`${t.ad || 'Tatil'} eklendi`, (v) => ({ ...v, tatiller: [...v.tatiller, { ...t, id: yeniId('t') }] }));
  },
  tatilSil(id: string) {
    d()('Tatil silindi', (v) => ({ ...v, tatiller: v.tatiller.filter((t) => t.id !== id) }));
  },

  // ----- Toplu -----

  tumVeriyiDegistir(v: Veri, aciklama: string) {
    const hata = veriDogrula(v);
    if (hata) throw new Error(hata);
    useDepo.getState().veriyiDegistir(v, aciklama);
  },
};
