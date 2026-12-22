/** 'YYYY-MM-DD' biçiminde yerel tarih. */
export type ISODate = string;
/** 'HH:MM' biçiminde saat. */
export type HHMM = string;
/** 1 = Pazartesi ... 7 = Pazar */
export type Gun = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Sinif = '9' | '10' | '11' | '12' | 'mezun' | 'diger';

export type UcretTipi = 'saatlik' | 'ders_basi' | 'aylik' | 'paket';

export interface Ucret {
  tip: UcretTipi;
  /** saatlik: 1 saatin ücreti; ders_basi: bir dersin ücreti; aylik: aylık ücret; paket: paketin toplam ücreti */
  tutar: number;
  /** Yalnızca paket için: paketteki ders sayısı (ör. 4) */
  paketDersSayisi?: number;
}

/**
 * Eski bir ücret. Tarih aralıkları hep 'bas dahil, bitti hariç' okunur:
 * bu ücret, kendinden önceki kaydın bittiği günden `bitti` gününe kadar (o gün hariç) geçerliydi.
 */
export interface EskiUcret {
  /** Yeni ücretin başladığı gün (bu ücretin artık geçmediği ilk gün) */
  bitti: ISODate;
  ucret: Ucret;
}

/** Öğrencinin ara verdiği dönem: ayrıldığı gün ile döndüğü gün arası ücret işlenmez */
export interface AraVerme {
  ayrilis: ISODate;
  donus: ISODate;
}

/** Kapanmış bir koçluk dönemi: [bas, bitti) aralığında aylık koçluk ücreti işlenir */
export interface KoclukDonemi {
  bas: ISODate;
  bitti: ISODate;
  aylikUcret: number;
}

export type SinavAlani = 'SAY' | 'EA' | 'SOZ' | 'DIL' | 'TYT';

export interface Kocluk {
  aktif: boolean;
  /** Aylık koçluk ücreti (0 olabilir: ders ücretine dahil) */
  aylikUcret: number;
  baslangic: ISODate;
  alan: SinavAlani;
  /** Hedef bölüm / üniversite, serbest metin */
  hedef?: string;
  /** Hedef TYT neti */
  hedefTytNet?: number;
  /** Hedef AYT neti */
  hedefAytNet?: number;
  /** Önceki koçluk dönemleri (koçluk kapatılınca ya da ücreti değişince geçmiş burada kalır) */
  gecmis?: KoclukDonemi[];
}

export interface Ogrenci {
  id: string;
  ad: string;
  sinif: Sinif;
  okul?: string;
  telefon?: string;
  veliAdi?: string;
  veliTelefon?: string;
  /** Listede ve takvimde ayırt etmek için renk (yalnızca yardımcı ipucu) */
  renk: string;
  /** Şu anki ücret */
  ucret: Ucret;
  /** Önceki ücretler, eskiden yeniye. Ücret değişince eski dersler eski ücretle hesaplanır. */
  ucretGecmisi?: EskiUcret[];
  /** Ücretlerin işlemeye başladığı gün */
  baslangic: ISODate;
  kocluk?: Kocluk;
  notlar?: string;
  /** Ayrılan öğrenci: bu tarihten sonra ders ve ücret işlenmez */
  ayrilisTarihi?: ISODate;
  /** Ayrılıp geri döndüğü dönemler */
  araVermeler?: AraVerme[];
  olusturma: string;
}

export type DersTuru = 'ders' | 'kocluk';

/** Her hafta tekrar eden ders (programdaki satır) */
export interface ProgramSatiri {
  id: string;
  ogrenciId: string;
  gun: Gun;
  saat: HHMM;
  sureDk: number;
  tur: DersTuru;
  /** Bu tarihten itibaren geçerli */
  baslangic: ISODate;
  /** Bu tarihe kadar (dahil) geçerli; boşsa süresiz */
  bitis?: ISODate;
}

export type DersDurumu =
  | 'planli'
  | 'yapildi'
  | 'ogrenci_iptal'
  | 'ogretmen_iptal'
  | 'ertelendi'
  /** Tatil/izin aralığına denk gelen ders (kaydedilmez, hesaplanır) */
  | 'tatil';

/** Verilen ödev sonraki derste nasıl geldi? */
export type OdevDurumu = 'yapti' | 'yarim' | 'yapmadi';

export type TelafiDurumu = 'gerekli' | 'yapildi' | 'gerek_yok';

/**
 * Kaydedilmiş bir ders. Programdan gelen bir dersin durumu değiştiğinde ya da
 * not eklendiğinde oluşur (id = `${programId}@${tarih}`). Ek/telafi dersleri de buradadır.
 */
export interface DersKaydi {
  id: string;
  ogrenciId: string;
  programId?: string;
  tarih: ISODate;
  saat: HHMM;
  sureDk: number;
  tur: DersTuru;
  durum: DersDurumu;
  /** İptal edilen ders yine de ücretlendirilsin mi? (ör. son dakika iptali) */
  ucretli?: boolean;
  telafi?: TelafiDurumu;
  /** Bu dersin telafisi olarak eklenen dersin id'si */
  telafiDersId?: string;
  /** Bu ders, şu dersin telafisi / ertelenmiş hali */
  yerineGectigiDersId?: string;
  /** Programda olmayan tek seferlik ders */
  ekDers?: boolean;
  /** Konu listesinden seçilen konular (bkz. domain/konular.ts, konuAnahtari) */
  konular?: string[];
  /** Konunun ayrıntısı ya da listede olmayan konu, serbest metin */
  konu?: string;
  /** Bu derste verilen ödev */
  odev?: string;
  /** Bu derste verilen ödev yapılmış mı? (sonraki derste işaretlenir) */
  odevDurumu?: OdevDurumu;
  /** Öğretmenin kendine notu: veliye giden hiçbir mesaja ya da rapora yazılmaz */
  not?: string;
}

export type OdemeYontemi = 'nakit' | 'havale' | 'diger';

export interface Odeme {
  id: string;
  ogrenciId: string;
  tarih: ISODate;
  tutar: number;
  yontem: OdemeYontemi;
  not?: string;
}

export interface DenemeBolumu {
  ad: string;
  soru: number;
  dogru: number;
  yanlis: number;
}

export type DenemeTuru = 'TYT' | 'AYT';

export interface Deneme {
  id: string;
  ogrenciId: string;
  tarih: ISODate;
  ad: string;
  tur: DenemeTuru;
  bolumler: DenemeBolumu[];
  /** Yanlış yapılan matematik konuları (konuAnahtari) */
  yanlisKonular?: string[];
}

export interface Gorusme {
  id: string;
  ogrenciId: string;
  tarih: ISODate;
  notlar: string;
  /** Öğrencinin o haftaki durumu: 1 (zor) ... 3 (iyi) */
  moral?: 1 | 2 | 3;
}

export interface HaftalikHedef {
  id: string;
  ogrenciId: string;
  /** Haftanın pazartesi günü */
  hafta: ISODate;
  metin: string;
  /** Soru hedefi (isteğe bağlı) */
  hedefSoru?: number;
  cozulenSoru?: number;
  /** Denemedeki yanlış konudan eklendiyse o konu (konuAnahtari) */
  konu?: string;
  tamam: boolean;
}

/** Bayram, sömestr ya da izin: bu aralıktaki programlı dersler yapılmaz */
export interface Tatil {
  id: string;
  ad: string;
  bas: ISODate;
  bit: ISODate;
}

export type KonuDurumu = 'calisiliyor' | 'tamam' | 'tekrar';

export type YaziBoyutu = 'normal' | 'buyuk' | 'cokbuyuk';

export interface Ayarlar {
  ogretmenAdi: string;
  yaziBoyutu: YaziBoyutu;
  /** Geçmiş günlerdeki işaretlenmemiş dersler "yapıldı" sayılsın */
  otomatikYapildi: boolean;
  ilkKurulumTamam: boolean;
  /** En son dışarıya yedek alınan an (ISO zaman) */
  sonYedek?: string;
  /** Uygulama örnek verilerle mi açık? */
  ornekVeri?: boolean;
  /** Boş saatleri hesaplamak için çalışma saatleri */
  calisma?: { haftaIci: { bas: HHMM; bit: HHMM }; haftaSonu: { bas: HHMM; bit: HHMM } | null };
  /** Ders hatırlatmaları (yalnızca Android uygulaması); yazılmamışsa domain/hatirlatma.ts içindeki varsayılan */
  hatirlatma?: { acik: boolean; dakika: number; dersSonu: boolean };
  /** YKS (TYT) tarihi: koçluk sayfasındaki geri sayım için */
  sinavTarihi?: ISODate;
}

export interface Veri {
  surum: number;
  ayarlar: Ayarlar;
  ogrenciler: Ogrenci[];
  program: ProgramSatiri[];
  dersler: DersKaydi[];
  odemeler: Odeme[];
  denemeler: Deneme[];
  gorusmeler: Gorusme[];
  hedefler: HaftalikHedef[];
  tatiller: Tatil[];
  /** konuDurumlari[ogrenciId][`${liste}|${konu}`] */
  konuDurumlari: Record<string, Record<string, KonuDurumu>>;
  /** Aylık gelişim raporundaki öğretmen notu: raporNotlari[ogrenciId]['2026-12'] */
  raporNotlari: Record<string, Record<string, string>>;
}
