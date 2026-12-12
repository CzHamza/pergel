import { describe, expect, it } from 'vitest';
import { bosVeri } from '../store/depo';
import type { DersKaydi, Kocluk, Ogrenci, ProgramSatiri, Veri } from './types';
import { ogrenciHesabi } from './hesap';
import { gununDersleri } from './program';
import { geriDonus, koclukGuncellemesi, programSatiriniDegistir, programSatiriniKaldir, ucretDegisikligi } from './donemler';

/*
 * Ücret hesabının zamana yayılan kuralları için geri dönüş testleri.
 * Her blok, bağımsız bir incelemede bulunan bir hatayı tekrar etmesin diye yazıldı.
 * 2026-12-01 ve 2026-12-08 Salı, 2026-12-12 Cumartesi.
 */

function ogrenci(p: Partial<Ogrenci> = {}): Ogrenci {
  return {
    id: 'a',
    ad: 'Ali Veli',
    sinif: '11',
    renk: '#000',
    ucret: { tip: 'saatlik', tutar: 1000 },
    baslangic: '2026-11-30',
    olusturma: '',
    ...p,
  };
}

function satir(p: Partial<ProgramSatiri> = {}): ProgramSatiri {
  return { id: 's1', ogrenciId: 'a', gun: 2, saat: '17:00', sureDk: 90, tur: 'ders', baslangic: '2026-11-30', ...p };
}

function kayit(p: Partial<DersKaydi> & Pick<DersKaydi, 'id' | 'tarih' | 'durum'>): DersKaydi {
  return { ogrenciId: 'a', saat: '17:00', sureDk: 90, tur: 'ders', ...p };
}

function veri(p: Partial<Veri> = {}): Veri {
  return { ...bosVeri(), ...p };
}

const koc = (p: Partial<Kocluk> = {}): Kocluk => ({ aktif: true, aylikUcret: 3000, baslangic: '2026-10-12', alan: 'SAY', ...p });
const borc = (v: Veri, bugun: string, id = 'a') => ogrenciHesabi(v, id, bugun).toplamTahakkuk;

describe('ders saati bugünden itibaren değişince', () => {
  // Salı 17:00 ders, 1,5 saat × 1000 = 1500. Bugün (8 Aralık Salı) yapıldı işaretlendi.
  const temel = () =>
    veri({
      ogrenciler: [ogrenci()],
      program: [satir()],
      dersler: [kayit({ id: 's1@2026-12-08', programId: 's1', tarih: '2026-12-08', durum: 'yapildi' })],
    });

  it('bugün yapılan ders başka güne taşınınca kaybolmaz', () => {
    const v = programSatiriniDegistir(temel(), 's1', { gun: 4, saat: '17:00', sureDk: 90, tur: 'ders' }, '2026-12-08', 's2');
    expect(borc(v, '2026-12-08')).toBe(3000); // 1 Aralık + 8 Aralık
    expect(borc(v, '2026-12-11')).toBe(4500); // + 10 Aralık Perşembe
  });

  it('yalnızca saat değişince bugünün dersi "yapıldı" olarak kalır', () => {
    const v = programSatiriniDegistir(temel(), 's1', { gun: 2, saat: '18:00', sureDk: 90, tur: 'ders' }, '2026-12-08', 's2');
    const bugunku = gununDersleri(v, '2026-12-08', '2026-12-08');
    expect(bugunku).toHaveLength(1);
    expect(bugunku[0].durum).toBe('yapildi');
    expect(bugunku[0].saat).toBe('17:00'); // yapılmış ders yapıldığı saatte kalır
  });

  it('ders saati bugünden kaldırılınca bugün yapılan ders ücretlenmeye devam eder', () => {
    const v = programSatiriniKaldir(temel(), 's1', '2026-12-08');
    expect(borc(v, '2026-12-12')).toBe(3000);
  });

  it('ertelenen dersin telafisi yeni düzenli dersle aynı saate denk gelirse iki kez sayılmaz', () => {
    // 8 Aralık Salı dersi 10 Aralık Perşembe 17:00'ye alındı, sonra program Perşembe'ye taşındı
    const v0 = veri({
      ogrenciler: [ogrenci()],
      program: [satir()],
      dersler: [
        kayit({ id: 's1@2026-12-08', programId: 's1', tarih: '2026-12-08', durum: 'ertelendi', telafi: 'gerekli', telafiDersId: 'd1' }),
        kayit({ id: 'd1', tarih: '2026-12-10', durum: 'planli', ekDers: true, yerineGectigiDersId: 's1@2026-12-08' }),
      ],
    });
    const v = programSatiriniDegistir(v0, 's1', { gun: 4, saat: '17:00', sureDk: 90, tur: 'ders' }, '2026-12-08', 's2');
    expect(gununDersleri(v, '2026-12-10', '2026-12-12')).toHaveLength(1);
    expect(borc(v, '2026-12-12')).toBe(3000); // 1 Aralık + 10 Aralık
  });

  it('zaten bitmiş bir satır geri açılmaz', () => {
    const v0 = veri({ ogrenciler: [ogrenci()], program: [satir({ bitis: '2026-12-01' })] });
    const v = programSatiriniDegistir(v0, 's1', { gun: 4, saat: '17:00', sureDk: 90, tur: 'ders' }, '2026-12-12', 's2');
    expect(v.program).toEqual(v0.program);
    expect(borc(v, '2026-12-12')).toBe(1500);
  });
});

describe('ücret değişince', () => {
  it('saatlik ücret artınca eski dersler eski ücretle kalır', () => {
    const o = ogrenci();
    const v0 = veri({
      ogrenciler: [o],
      program: [satir()],
      odemeler: [{ id: 'p', ogrenciId: 'a', tarih: '2026-12-09', tutar: 3000, yontem: 'nakit' }],
    });
    expect(ogrenciHesabi(v0, 'a', '2026-12-12').bakiye).toBe(0);
    const v = veri({ ...v0, ogrenciler: [{ ...o, ...ucretDegisikligi(o, { tip: 'saatlik', tutar: 1200 }, '2026-12-12') }] });
    expect(ogrenciHesabi(v, 'a', '2026-12-12').bakiye).toBe(0);
    expect(ogrenciHesabi(v, 'a', '2026-12-16').bakiye).toBe(1800); // 15 Aralık: 1,5 × 1200
  });

  it('aylık ücret artınca önceki aylar eski ücretle kalır, ayın günü kaymaz', () => {
    const o = ogrenci({ ucret: { tip: 'aylik', tutar: 6000 }, baslangic: '2026-09-01' });
    expect(borc(veri({ ogrenciler: [o] }), '2026-12-12')).toBe(24000);
    const yeni = { ...o, ...ucretDegisikligi(o, { tip: 'aylik', tutar: 7000 }, '2026-12-12') };
    const v = veri({ ogrenciler: [yeni] });
    expect(borc(v, '2026-12-12')).toBe(24000);
    expect(borc(v, '2027-01-05')).toBe(31000); // 1 Ocak'ta yeni ücret
  });

  it('saatlikten aylığa geçince geçmiş dersler saatlik, sonrası aylık işler', () => {
    const o = ogrenci();
    const yeni = { ...o, ...ucretDegisikligi(o, { tip: 'aylik', tutar: 6000 }, '2026-12-12') };
    const v = veri({ ogrenciler: [yeni], program: [satir()] });
    expect(borc(v, '2026-12-12')).toBe(1500 + 1500 + 6000);
    expect(borc(v, '2026-12-20')).toBe(9000); // 15 Aralık dersi artık aylığa dahil
  });

  it('başlangıç gününden önceki bir tarih seçilirse düzeltme sayılır, geçmiş tutulmaz', () => {
    const o = ogrenci();
    expect(ucretDegisikligi(o, { tip: 'saatlik', tutar: 1200 }, '2026-11-30').ucretGecmisi).toBeUndefined();
  });
});

describe('koçluk', () => {
  it('sonradan açılan koçluk öğrencinin başlangıcından değil açıldığı günden işler', () => {
    const o = ogrenci({ ucret: { tip: 'saatlik', tutar: 0 }, baslangic: '2026-06-01' });
    const k = koclukGuncellemesi(undefined, { ...koc(), baslangic: '2026-12-12' }, '2026-12-12');
    expect(borc(veri({ ogrenciler: [{ ...o, kocluk: k }] }), '2026-12-12')).toBe(3000);
  });

  it('koçluk kapatılınca geçmiş koçluk ücretleri silinmez', () => {
    const o = ogrenci({ ucret: { tip: 'saatlik', tutar: 0 }, kocluk: koc() });
    expect(borc(veri({ ogrenciler: [o] }), '2026-12-12')).toBe(9000); // 12 Eki, 12 Kas, 12 Ara
    const kapali = koclukGuncellemesi(o.kocluk, { ...koc(), aktif: false }, '2026-12-12');
    const v = veri({ ogrenciler: [{ ...o, kocluk: kapali }] });
    expect(borc(v, '2026-12-12')).toBe(6000); // kapattığı gün yeni ay işlemez
    expect(borc(v, '2027-03-01')).toBe(6000);
    // Yeniden açınca açıldığı günden sayılır; kapalı aylar ücretlenmez
    const acik = koclukGuncellemesi(kapali, { ...koc(), baslangic: '2027-01-20' }, '2027-01-20');
    expect(borc(veri({ ogrenciler: [{ ...o, kocluk: acik }] }), '2027-02-25')).toBe(12000);
  });

  it('koçluk ücreti değişince önceki aylar eski ücretle kalır', () => {
    const o = ogrenci({ ucret: { tip: 'saatlik', tutar: 0 }, kocluk: koc() });
    const k = koclukGuncellemesi(o.kocluk, { ...koc(), aylikUcret: 4000 }, '2026-12-20');
    const v = veri({ ogrenciler: [{ ...o, kocluk: k }] });
    expect(borc(v, '2027-01-15')).toBe(3000 * 3 + 4000); // ayın 12'si korunur
  });
});

describe('ayrılma ve geri dönme', () => {
  it('geri dönen öğrenciye aradaki aylar ücretlenmez', () => {
    const o = ogrenci({ ucret: { tip: 'aylik', tutar: 6000 }, baslangic: '2026-06-01', ayrilisTarihi: '2026-08-15' });
    expect(borc(veri({ ogrenciler: [o] }), '2026-12-12')).toBe(18000); // Haziran, Temmuz, Ağustos
    const donen = { ...o, ...geriDonus(o, '2026-12-12') };
    expect(borc(veri({ ogrenciler: [donen] }), '2026-12-12')).toBe(24000); // + dönüş günü
  });

  it('ayın ücret gününde ayrılan öğrenciye o ay ücret işlenmez', () => {
    const o = ogrenci({ ucret: { tip: 'aylik', tutar: 6000 }, baslangic: '2026-10-12', ayrilisTarihi: '2026-12-12' });
    expect(borc(veri({ ogrenciler: [o] }), '2026-12-12')).toBe(12000);
  });

  it('ayrıldıktan sonraki ek ders programda görünmez', () => {
    const v = veri({
      ogrenciler: [ogrenci({ ayrilisTarihi: '2026-12-05' })],
      dersler: [kayit({ id: 'd1', tarih: '2026-12-10', durum: 'planli', ekDers: true })],
    });
    expect(gununDersleri(v, '2026-12-10', '2026-12-08')).toHaveLength(0);
  });
});

describe('paket', () => {
  it('ilk paketin tarihi ilk ders yapılınca kaymaz', () => {
    const o = ogrenci({ ucret: { tip: 'paket', tutar: 6000, paketDersSayisi: 4 }, baslangic: '2026-11-02' });
    const once = ogrenciHesabi(veri({ ogrenciler: [o] }), 'a', '2026-11-05');
    const sonra = ogrenciHesabi(veri({ ogrenciler: [o], program: [satir({ baslangic: '2026-11-02' })] }), 'a', '2026-11-30');
    expect(once.satirlar[0].tarih).toBe('2026-11-02');
    expect(sonra.satirlar[0].tarih).toBe('2026-11-02');
    expect(sonra.paket).toMatchObject({ paketSayisi: 1, kullanilan: 4, kalan: 0 });
  });
});
