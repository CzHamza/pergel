import { beforeEach, describe, expect, it } from 'vitest';
import { bosVeri, islemler, useDepo } from '../store/depo';
import { goc } from '../store/goc';
import { ornekVeri } from '../store/ornekVeri';
import type { Deneme, DersKaydi, Ogrenci, ProgramSatiri, Veri } from './types';
import { konuYazi, oncekiNotluDers } from './dersNotu';
import { aylikGelisim, gelisimBosMu, odevOzeti, tekrarEdenKonular } from './gelisim';
import { gununDersleri } from './program';
import { tumListeler } from './konular';
import { gelisimRaporuMesaji } from './mesajlar';
import { jpegPdf } from '../lib/pdf';
import { satirlaraBol } from '../lib/raporCizimi';
import { bugun, gunEkle, haftaninGunu } from '../lib/tarih';

// 2026-12-08, 15 ve 22 Aralık Salı
const BUGUN = '2026-12-22';
const TUREV = 'ayt|Limit ve Türev|Türev';
const LIMIT = 'ayt|Limit ve Türev|Limit';

const ogrenci = (p: Partial<Ogrenci> = {}): Ogrenci => ({
  id: 'a', ad: 'Ali Veli', sinif: '12', renk: '#000', ucret: { tip: 'saatlik', tutar: 1000 }, baslangic: '2026-11-02', olusturma: '', ...p,
});
const satir = (p: Partial<ProgramSatiri> = {}): ProgramSatiri => ({
  id: 's1', ogrenciId: 'a', gun: 2, saat: '17:00', sureDk: 90, tur: 'ders', baslangic: '2026-11-02', ...p,
});
const ders = (tarih: string, p: Partial<DersKaydi> = {}): DersKaydi => ({
  id: `s1@${tarih}`, programId: 's1', ogrenciId: 'a', tarih, saat: '17:00', sureDk: 90, tur: 'ders', durum: 'yapildi', ...p,
});
const deneme = (id: string, tarih: string, yanlisKonular?: string[], p: Partial<Deneme> = {}): Deneme => ({
  id, ogrenciId: 'a', tarih, ad: id, tur: 'TYT', bolumler: [], yanlisKonular, ...p,
});
const veri = (p: Partial<Veri> = {}): Veri => ({ ...bosVeri(), ogrenciler: [ogrenci()], program: [satir()], ...p });
const bugunku = { ogrenciId: 'a', tarih: BUGUN, saat: '17:00', tur: 'ders' as const };

describe('konu yazısı', () => {
  it('listeden seçilen konu ile ayrıntı birleşir', () => {
    expect(konuYazi({ konular: [TUREV], konu: 'zincir kuralı' })).toBe('Türev: zincir kuralı');
    expect(konuYazi({ konular: [LIMIT, TUREV] })).toBe('Limit, Türev');
    expect(konuYazi({ konu: 'eski serbest metin' })).toBe('eski serbest metin');
    expect(konuYazi({})).toBeUndefined();
    expect(konuYazi(undefined)).toBeUndefined();
  });
});

describe('geçen ders', () => {
  it('en son yapılan notlu dersi bulur', () => {
    const v = veri({ dersler: [ders('2026-12-15', { odev: 's. 10' }), ders('2026-12-08', { odev: 's. 5' })] });
    expect(oncekiNotluDers(v, bugunku, BUGUN)?.odev).toBe('s. 10');
    expect(oncekiNotluDers(v, { ...bugunku, tarih: '2026-12-15' }, BUGUN)?.odev).toBe('s. 5');
  });
  it('yapılmayan, notsuz, başka öğrencinin ve koçluk dersini saymaz', () => {
    const v = veri({
      dersler: [
        ders('2026-12-08', { konu: 'Limit' }),
        ders('2026-12-15', { konu: 'iptal', durum: 'ogrenci_iptal' }),
        ders('2026-12-16', { id: 'x1' }),
        ders('2026-12-17', { id: 'x2', konu: 'başkası', ogrenciId: 'b' }),
        ders('2026-12-18', { id: 'x3', konu: 'plan', tur: 'kocluk' }),
      ],
    });
    expect(oncekiNotluDers(v, bugunku, BUGUN)?.konu).toBe('Limit');
  });
  it('işaretlenmemiş geçmiş ders sayılır, tatile denk geleni ve bugünkü sayılmaz', () => {
    const d = ders('2026-12-15', { durum: 'planli', konu: 'Limit' });
    expect(oncekiNotluDers(veri({ dersler: [d] }), bugunku, BUGUN)?.konu).toBe('Limit');
    const tatiller = [{ id: 't', ad: 'Tatil', bas: '2026-12-14', bit: '2026-12-16' }];
    expect(oncekiNotluDers(veri({ dersler: [d], tatiller }), bugunku, BUGUN)).toBeUndefined();
    expect(oncekiNotluDers(veri({ dersler: [ders(BUGUN, { durum: 'planli', konu: 'x' })] }), { ...bugunku, saat: '19:00' }, BUGUN)).toBeUndefined();
  });
});

describe('ders notu kaydı (depo)', () => {
  const T = gunEkle(bugun(), -7);
  beforeEach(() => {
    localStorage.clear();
    useDepo.setState({ veri: veri({ program: [satir({ gun: haftaninGunu(T), baslangic: gunEkle(T, -7) })], ogrenciler: [ogrenci({ baslangic: gunEkle(T, -7) })] }), gecmis: [], bildirim: null });
  });
  const olay = () => gununDersleri(useDepo.getState().veri, T, bugun())[0];
  const v = () => useDepo.getState().veri;
  const not = (konular: { anahtar: string; bitti: boolean }[], odev = '') => islemler.dersNotuKaydet(olay(), { konular, konu: ' ', odev, not: '' }, 'kaydedildi');

  it('konular takibe geçer ve tek "Geri al" ikisini de geri alır', () => {
    not([{ anahtar: TUREV, bitti: false }, { anahtar: LIMIT, bitti: true }], 's. 10');
    expect(v().konuDurumlari.a).toEqual({ [TUREV]: 'calisiliyor', [LIMIT]: 'tamam' });
    expect(v().dersler[0]).toMatchObject({ konular: [TUREV, LIMIT], konu: undefined, odev: 's. 10' });
    useDepo.getState().geriAl();
    expect(v().dersler).toEqual([]);
    expect(v().konuDurumlari).toEqual({});
  });
  it('"Tekrar lazım" denmiş konu süren derste öyle kalır, bitince değişir', () => {
    islemler.konuDurumuAyarla('a', TUREV, 'tekrar', '');
    not([{ anahtar: TUREV, bitti: false }]);
    expect(v().konuDurumlari.a[TUREV]).toBe('tekrar');
    not([{ anahtar: TUREV, bitti: true }]);
    expect(v().konuDurumlari.a[TUREV]).toBe('tamam');
  });
  it('ödev düzeltilince işareti kalır, silinince kalkar', () => {
    not([], 's. 10');
    islemler.odevDurumuYaz(v().dersler[0].id, 'yarim', 'Ali');
    not([], 's. 12');
    expect(v().dersler[0]).toMatchObject({ odev: 's. 12', odevDurumu: 'yarim' });
    not([], '');
    expect(v().dersler[0].odevDurumu).toBeUndefined();
  });
  it('rapor notu yazılır, silinir; öğrenci silinince o da silinir', () => {
    islemler.raporNotuYaz('a', '2026-12', ' İyi gidiyor ');
    expect(v().raporNotlari.a).toEqual({ '2026-12': 'İyi gidiyor' });
    islemler.raporNotuYaz('a', '2026-12', '');
    expect(v().raporNotlari.a).toEqual({});
    islemler.raporNotuYaz('a', '2026-11', 'x');
    islemler.ogrenciSil('a');
    expect(v().raporNotlari).toEqual({});
  });
});

describe('tekrar eden yanlış konular', () => {
  it('kaç denemede yanlış yapıldığını sayar; eşitlikte yeni olan önde', () => {
    const d = [deneme('1', '2026-10-01', ['x|x|A', 'x|x|B']), deneme('2', '2026-11-01', ['x|x|B', 'x|x|B']), deneme('3', '2026-12-01', ['x|x|C'])];
    expect(tekrarEdenKonular(d)).toEqual([{ anahtar: 'x|x|B', kez: 2 }, { anahtar: 'x|x|C', kez: 1 }, { anahtar: 'x|x|A', kez: 1 }]);
    expect(tekrarEdenKonular(d, 1)).toEqual([{ anahtar: 'x|x|C', kez: 1 }]);
    expect(tekrarEdenKonular([deneme('4', '2026-12-01')])).toEqual([]);
  });
});

describe('aylık gelişim', () => {
  const v = veri({
    program: [satir(), satir({ id: 'k1', gun: 3, tur: 'kocluk', sureDk: 60 })],
    dersler: [
      ders('2026-11-24', { konu: 'geçen ay', odev: 'x', odevDurumu: 'yapti' }),
      ders('2026-12-01', { konular: [LIMIT], odev: 's. 1', odevDurumu: 'yapti', not: 'GİZLİ' }),
      ders('2026-12-08', { konular: [TUREV], odev: 's. 2', odevDurumu: 'yapmadi' }),
      ders('2026-12-15', { konu: 'olmadı', durum: 'ogrenci_iptal', odev: 's. 3', odevDurumu: 'yarim' }),
    ],
    denemeler: [deneme('kasım', '2026-11-20', ['x|x|A']), deneme('aralık', '2026-12-05', ['x|x|B']), deneme('ocak', '2027-01-05')],
  });
  it('yalnızca o ayın yapılan derslerini, ödevlerini ve denemelerini alır', () => {
    const g = aylikGelisim(v, 'a', '2026-12', BUGUN);
    expect(g.dersSayisi).toBe(2);
    expect(g.dersDakika).toBe(180);
    expect(g.koclukSayisi).toBe(3); // 2, 9, 16 Aralık
    expect(g.dersler.map((d) => d.konu)).toEqual(['Limit', 'Türev']);
    expect(odevOzeti(g.odevler)).toBe('1 tam, 1 yapılmadı');
    expect(g.denemeler.map((d) => d.id)).toEqual(['aralık']);
    expect(g.netGecmisi.TYT.map((d) => d.id)).toEqual(['kasım', 'aralık']);
    expect(g.tekrarKonulari).toEqual([{ anahtar: 'x|x|B', kez: 1 }]);
  });
  it('öğretmenin kendine notu rapora girmez', () => {
    expect(JSON.stringify(aylikGelisim(v, 'a', '2026-12', BUGUN))).not.toContain('GİZLİ');
  });
  it('kayıt olmayan ve gelecek ay boştur', () => {
    expect(gelisimBosMu(aylikGelisim(v, 'a', '2026-10', BUGUN))).toBe(true);
    expect(gelisimBosMu(aylikGelisim({ ...v, denemeler: [] }, 'a', '2027-01', BUGUN))).toBe(true);
    expect(odevOzeti({ yapti: 0, yarim: 0, yapmadi: 0 })).toBeNull();
  });
  it('mesaj veliye ve öğrenciye göre yazılır', () => {
    expect(gelisimRaporuMesaji({ ogrenci: ogrenci({ veliAdi: 'Sema Hanım', veliTelefon: '0532 111 22 33' }), ogretmen: 'Hatice', ayAdi: 'Aralık' })).toBe(
      "Merhaba Sema Hanım,\nAli'nin Aralık ayı gelişim raporunu gönderiyorum. Sorularınız olursa yazabilirsiniz.\n\nHatice",
    );
    expect(gelisimRaporuMesaji({ ogrenci: ogrenci({ telefon: '0532 111 22 33' }), ogretmen: '', ayAdi: 'Aralık' })).toContain('Merhaba Ali,\nAralık ayı');
  });
});

describe('örnek veri ve eski yedekler', () => {
  it('örneklerdeki bütün konular listelerde gerçekten var', () => {
    const v = ornekVeri(BUGUN);
    const hepsi = new Set(tumListeler().flatMap((l) => l.uniteler.flatMap((u) => u.konular.map((k) => `${l.anahtar}|${u.unite}|${k}`))));
    const kullanilan = [...v.dersler.flatMap((d) => d.konular ?? []), ...v.denemeler.flatMap((d) => d.yanlisKonular ?? [])];
    expect(kullanilan.length).toBeGreaterThan(5);
    expect(kullanilan.filter((k) => !hepsi.has(k))).toEqual([]);
    expect(new Set(v.dersler.map((d) => d.id)).size).toBe(v.dersler.length);
  });
  it('rapor notu alanı olmayan eski yedek açılır', () => {
    const { raporNotlari: _, ...eski } = veri();
    expect(goc(eski).raporNotlari).toEqual({});
  });
});

describe('PDF', () => {
  it('çapraz başvuru tablosu nesnelerin gerçek yerini gösterir', () => {
    const pdf = jpegPdf([{ jpeg: new Uint8Array([255, 216, 0, 200, 255, 217]), en: 10, boy: 20 }, { jpeg: new Uint8Array([1]), en: 1, boy: 1 }], 'Şule: gelişim');
    const metin = Array.from(pdf, (b) => String.fromCharCode(b)).join('');
    const xref = Number(metin.match(/startxref\n(\d+)/)![1]);
    expect(metin.slice(xref, xref + 4)).toBe('xref');
    const konumlar = [...metin.slice(xref).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    expect(konumlar).toHaveLength(9);
    konumlar.forEach((k, i) => expect(metin.slice(k, k + 8)).toContain(`${i + 1} 0 obj`));
    expect(metin).toContain('/Count 2');
    expect(metin).toContain('<feff015e0075');
  });
  it('satırlar genişliği aşmaz, uzun kelime bölünür', () => {
    const bol = (s: string) => satirlaraBol(s, 10, (x) => x.length);
    expect(bol('bir iki üç dört')).toEqual(['bir iki üç', 'dört']);
    expect(bol('abcdefghijklmno pq')).toEqual(['abcdefghij', 'klmno pq']);
    expect(bol('a\n\nb')).toEqual(['a', '', 'b']);
    expect(bol('')).toEqual(['']);
  });
});
