import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bosVeri, DEPO_ANAHTARI, gunlukOtomatikYedek, islemler, oku, useDepo } from './depo';
import { goc } from './goc';
import { ornekVeri } from './ornekVeri';
import { gununDersleri } from '../domain/program';
import { ogrenciHesabi } from '../domain/hesap';
import type { Ogrenci, Veri } from '../domain/types';

const ogrenci = (p: Partial<Ogrenci> = {}): Ogrenci => ({
  id: 'a', ad: 'Ali Veli', sinif: '11', renk: '#000', ucret: { tip: 'saatlik', tutar: 1000 }, baslangic: '2026-11-30', olusturma: '', ...p,
});
const kur = (p: Partial<Veri> = {}) => useDepo.setState({ veri: { ...bosVeri(), ...p }, gecmis: [], bildirim: null });
const simdi = () => useDepo.getState();

beforeEach(() => {
  localStorage.clear();
  kur();
});

describe('geri alma', () => {
  it('işlem geri alınır ve telefona da yazılır', () => {
    kur({ ogrenciler: [ogrenci()] });
    islemler.odemeEkle({ ogrenciId: 'a', tarih: '2026-12-01', tutar: 500, yontem: 'nakit' }, 'Ali');
    expect(simdi().veri.odemeler).toHaveLength(1);
    simdi().geriAl();
    expect(simdi().veri.odemeler).toHaveLength(0);
    expect(oku().odemeler).toHaveLength(0);
  });

  it('arka planda yazılan ayar geri almayla eskiye dönmez, bildirim de çıkarmaz', () => {
    kur({ ogrenciler: [ogrenci()] });
    islemler.odemeEkle({ ogrenciId: 'a', tarih: '2026-12-01', tutar: 500, yontem: 'nakit' }, 'Ali');
    const bildirim = simdi().bildirim;
    islemler.ayarlariSessizceYaz({ ilkKurulumTamam: true });
    expect(simdi().bildirim).toBe(bildirim);
    expect(simdi().gecmis).toHaveLength(1);
    simdi().geriAl();
    expect(simdi().veri.odemeler).toHaveLength(0);
    expect(simdi().veri.ayarlar.ilkKurulumTamam).toBe(true);
  });

  it('başka sekmede değişiklik olunca eski geri alma listesi silinir', () => {
    kur({ ogrenciler: [ogrenci()] });
    islemler.odemeEkle({ ogrenciId: 'a', tarih: '2026-12-01', tutar: 500, yontem: 'nakit' }, 'Ali');
    const obur = { ...bosVeri(), ogrenciler: [ogrenci(), ogrenci({ id: 'b' })] };
    window.dispatchEvent(new StorageEvent('storage', { key: DEPO_ANAHTARI, newValue: JSON.stringify(obur) }));
    expect(simdi().veri.ogrenciler).toHaveLength(2);
    expect(simdi().gecmis).toHaveLength(0);
  });
});

describe('dersler ve ödemeler', () => {
  it('başka güne alınan ders sonradan "yapıldı" olunca iki kez ücretlenmez', () => {
    kur({
      ogrenciler: [ogrenci()],
      program: [{ id: 's1', ogrenciId: 'a', gun: 2, saat: '17:00', sureDk: 60, tur: 'ders', baslangic: '2026-12-08' }],
    });
    const olay = () => gununDersleri(simdi().veri, '2026-12-08', '2026-12-12')[0];
    islemler.dersErtele(olay(), '2026-12-10', '18:00');
    expect(simdi().veri.dersler).toHaveLength(2);
    islemler.iptaliKaldir(olay(), 'yapildi', 'Ders yapıldı');
    expect(simdi().veri.dersler).toHaveLength(1);
    expect(ogrenciHesabi(simdi().veri, 'a', '2026-12-12').toplamTahakkuk).toBe(1000);
  });

  // 2026-12-08 ve 2026-12-15 Salı
  const salilari = { id: 's1', ogrenciId: 'a', gun: 2 as const, saat: '17:00', sureDk: 60, tur: 'ders' as const, baslangic: '2026-12-08' };
  const gun = (tarih: string, bugunT: string) => gununDersleri(simdi().veri, tarih, bugunT);

  it('yalnızca o günün dersi iptal olur; iptal kalkınca ders yeniden planlı olur', () => {
    kur({ ogrenciler: [ogrenci()], program: [salilari] });
    islemler.dersKaydet(gun('2026-12-08', '2026-12-08')[0], { durum: 'ogretmen_iptal', telafi: 'gerekli' }, 'İptal');
    expect(gun('2026-12-15', '2026-12-08')[0].durum).toBe('planli');
    expect(ogrenciHesabi(simdi().veri, 'a', '2026-12-09').toplamTahakkuk).toBe(0);
    islemler.iptaliKaldir(gun('2026-12-08', '2026-12-08')[0], 'planli', 'Geri geldi');
    expect(gun('2026-12-08', '2026-12-08')[0].durum).toBe('planli');
    expect(ogrenciHesabi(simdi().veri, 'a', '2026-12-08').toplamTahakkuk).toBe(0);
    expect(ogrenciHesabi(simdi().veri, 'a', '2026-12-09').toplamTahakkuk).toBe(1000);
  });

  it('çalışma ders günü bitince o günkü ders ancak yapılacaksa ücretlenir', () => {
    kur({ ogrenciler: [ogrenci()], program: [salilari] });
    islemler.ogrenciAyrildi('a', '2026-12-08');
    expect(gun('2026-12-15', '2026-12-08')).toEqual([]);
    expect(ogrenciHesabi(simdi().veri, 'a', '2026-12-20').toplamTahakkuk).toBe(1000);
    simdi().geriAl();
    islemler.ogrenciAyrildi('a', '2026-12-08', gun('2026-12-08', '2026-12-08'));
    expect(gun('2026-12-08', '2026-12-08')[0].durum).toBe('ogretmen_iptal');
    expect(ogrenciHesabi(simdi().veri, 'a', '2026-12-20').toplamTahakkuk).toBe(0);
    // Tek "Geri al" hem ayrılmayı hem iptali geri alır
    simdi().geriAl();
    expect(simdi().veri.ogrenciler[0].ayrilisTarihi).toBeUndefined();
    expect(gun('2026-12-08', '2026-12-08')[0].durum).toBe('planli');
  });

  it('kayıtlı ödeme düzeltilir ve silinir', () => {
    kur({ ogrenciler: [ogrenci()] });
    const id = islemler.odemeEkle({ ogrenciId: 'a', tarih: '2026-12-01', tutar: 500, yontem: 'nakit' }, 'Ali');
    islemler.odemeGuncelle(id, { tutar: 750 });
    expect(simdi().veri.odemeler[0].tutar).toBe(750);
    islemler.odemeSil(id);
    expect(simdi().veri.odemeler).toHaveLength(0);
  });
});

describe('örnekleri silme', () => {
  it('denerken eklenen gerçek öğrenci ve ayarlar kalır', () => {
    const ornek = ornekVeri('2026-12-12');
    kur({ ...ornek, ayarlar: { ...ornek.ayarlar, ogretmenAdi: 'Hatice Öğretmen' } });
    const id = islemler.ogrenciEkle({ ad: 'Gerçek Öğrenci', sinif: '9', renk: '#000', ucret: { tip: 'saatlik', tutar: 1 }, baslangic: '2026-12-01' }, []);
    islemler.ornekleriSil();
    const v = simdi().veri;
    expect(v.ogrenciler.map((o) => o.id)).toEqual([id]);
    expect([...v.program, ...v.dersler, ...v.odemeler, ...v.denemeler, ...v.hedefler, ...v.gorusmeler]).toEqual([]);
    expect(v.ayarlar.ogretmenAdi).toBe('Hatice Öğretmen');
  });
});

describe('bozuk veri', () => {
  it('okunamayan veri kaybolmaz: kopyası ayrılır, son otomatik yedek açılır', () => {
    const hata = vi.spyOn(console, 'error').mockImplementation(() => {});
    gunlukOtomatikYedek({ ...bosVeri(), ogrenciler: [ogrenci()] }, '2026-12-11');
    localStorage.setItem(DEPO_ANAHTARI, '{"ogrenciler": [');
    expect(oku().ogrenciler).toHaveLength(1);
    expect(localStorage.getItem('pergel:okunamayan-veri')).toBe('{"ogrenciler": [');
    hata.mockRestore();
  });
  it('yanlış türdeki alanlar uygulamayı düşürmez', () => {
    const v = goc({ ogrenciler: [null, { id: 'a' }], program: 'x', dersler: {}, ayarlar: [], konuDurumlari: [] });
    expect(v.ogrenciler).toHaveLength(1);
    expect(v.program).toEqual([]);
    expect(v.dersler).toEqual([]);
    expect(v.ayarlar.otomatikYapildi).toBe(true);
    expect(v.konuDurumlari).toEqual({});
  });
});
