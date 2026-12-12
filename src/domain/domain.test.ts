import { describe, expect, it } from 'vitest';
import { bosVeri } from '../store/depo';
import type { Ogrenci, ProgramSatiri, Veri } from './types';
import { bosSaatler, dersOlaylari, gununDersleri, haftalikYuk, olayAnahtari, programCakismasi, telafiBekleyenler } from './program';
import { aylikRapor, ogrenciHesabi } from './hesap';
import { net, toplamNet, netEgilimi, denemeBolumleri } from './kocluk';
import { ayEkle, haftaBasi, haftaninGunu, sureYazi, uzunTarih, toplamSaatYazi } from '../lib/tarih';
import { tutarOku, tl } from '../lib/para';
import { waNumarasi, whatsappLinki, telefonGoster } from '../lib/telefon';
import { adinin, saate, saatte } from '../lib/turkce';
import { odemeHatirlatmaMesaji, dersDegisikligiMesaji, dersSonrasiMesaji } from './mesajlar';
import { ornekVeri } from '../store/ornekVeri';

const BUGUN = '2026-12-12'; // Cumartesi

function ogrenci(p: Partial<Ogrenci> = {}): Ogrenci {
  return {
    id: 'a',
    ad: 'Ali Veli',
    sinif: '11',
    renk: '#000',
    ucret: { tip: 'saatlik', tutar: 1000 },
    baslangic: '2026-11-30', // Pazartesi
    olusturma: '',
    ...p,
  };
}

function satir(p: Partial<ProgramSatiri> = {}): ProgramSatiri {
  return { id: 's1', ogrenciId: 'a', gun: 2, saat: '17:00', sureDk: 90, tur: 'ders', baslangic: '2026-11-30', ...p };
}

function veri(p: Partial<Veri> = {}): Veri {
  return { ...bosVeri(), ...p };
}

describe('tarih yardımcıları', () => {
  it('haftanın günü pazartesi=1 pazar=7', () => {
    expect(haftaninGunu('2026-12-12')).toBe(6);
    expect(haftaninGunu('2026-12-13')).toBe(7);
    expect(haftaninGunu('2026-12-14')).toBe(1);
    expect(haftaBasi('2026-12-13')).toBe('2026-12-07');
  });
  it('ay ekleme ay sonuna yuvarlar', () => {
    expect(ayEkle('2026-01-31', 1)).toBe('2026-02-28');
    expect(ayEkle('2026-12-15', 1)).toBe('2027-01-15');
    expect(ayEkle('2026-03-15', -3)).toBe('2025-12-15');
  });
  it('türkçe yazımlar', () => {
    expect(uzunTarih('2026-12-12')).toBe('12 Aralık Cumartesi');
    expect(sureYazi(90)).toBe('1,5 saat');
    expect(sureYazi(60)).toBe('1 saat');
    expect(sureYazi(45)).toBe('45 dakika');
    expect(sureYazi(75)).toBe('1 saat 15 dakika');
    expect(toplamSaatYazi(780)).toBe('13 saat');
  });
});

describe('para ve telefon', () => {
  it('tutar okuma', () => {
    expect(tutarOku('1.500')).toBe(1500);
    expect(tutarOku('1500')).toBe(1500);
    expect(tutarOku('1500,50')).toBe(1500.5);
    expect(tutarOku('1.250,75 TL')).toBe(1250.75);
    expect(tutarOku('')).toBeNull();
    expect(tl(12500)).toBe('12.500 TL');
  });
  it('türk telefon numaralarını whatsapp biçimine çevirir', () => {
    expect(waNumarasi('0532 123 45 67')).toBe('905321234567');
    expect(waNumarasi('+90 (532) 123-45-67')).toBe('905321234567');
    expect(waNumarasi('5321234567')).toBe('905321234567');
    expect(waNumarasi('00905321234567')).toBe('905321234567');
    expect(waNumarasi('123')).toBeNull();
    expect(whatsappLinki('0532 123 45 67', 'Merhaba\nYarın')).toBe('https://wa.me/905321234567?text=Merhaba%0AYar%C4%B1n');
    expect(telefonGoster('905321234567')).toBe('0532 123 45 67');
  });
});

describe('türkçe ekler', () => {
  it('isimlere doğru ilgi eki', () => {
    expect(adinin('Ali')).toBe("Ali'nin");
    expect(adinin('Ayşe')).toBe("Ayşe'nin");
    expect(adinin('Can')).toBe("Can'ın");
    expect(adinin('Yusuf')).toBe("Yusuf'un");
    expect(adinin('Gül')).toBe("Gül'ün");
    expect(adinin('Kübra')).toBe("Kübra'nın");
    expect(adinin('Zeynep')).toBe("Zeynep'in");
  });
  it('saatlere doğru ekler', () => {
    expect(saatte('15:00')).toBe("15:00'te");
    expect(saatte('17:00')).toBe("17:00'de");
    expect(saatte('16:30')).toBe("16:30'da");
    expect(saatte('16:40')).toBe("16:40'ta");
    expect(saate('18:00')).toBe("18:00'e");
    expect(saate('19:00')).toBe("19:00'a");
    expect(saate('20:00')).toBe("20:00'ye");
    expect(saate('16:00')).toBe("16:00'ya");
  });
  it('mesajlarda ekler doğru', () => {
    const m = odemeHatirlatmaMesaji({ ogrenci: ogrenci({ ad: 'Can Yılmaz', veliAdi: 'Murat Bey' }), ogretmen: 'Hatice Öğretmen', tutar: 2000 });
    expect(m).toContain("Merhaba Murat Bey,");
    expect(m).toContain("Can'ın ders ücreti");
    expect(m).toContain('2.000 TL');
    const d = dersDegisikligiMesaji({ ogrenci: ogrenci(), ogretmen: '', eskiTarih: '2026-12-15', eskiSaat: '15:00', yeniTarih: '2026-12-16', yeniSaat: '19:00' });
    expect(d).toContain("saat 15:00'teki dersimizi");
    expect(d).toContain("saat 19:00'a alıyoruz");
  });
  it('ders sonrası mesajı günün saatine göre biter', () => {
    const sabah = dersSonrasiMesaji({ ogrenci: ogrenci({ ad: 'Elif Kaya' }), ogretmen: '', konu: 'Türev', saat: 11 });
    expect(sabah).toContain('Bugün Elif ile dersimizi yaptık.');
    expect(sabah).toContain('İşlediğimiz konu: Türev');
    expect(sabah).toContain('İyi günler dilerim.');
    expect(dersSonrasiMesaji({ ogrenci: ogrenci(), ogretmen: '', saat: 20 })).toContain('İyi akşamlar dilerim.');
  });
});

describe('program', () => {
  it('haftalık dersleri tarihlere yayar ve geçmişi otomatik yapıldı sayar', () => {
    const v = veri({ ogrenciler: [ogrenci()], program: [satir()] });
    const olaylar = dersOlaylari(v, '2026-11-30', '2026-12-20', BUGUN);
    expect(olaylar.map((o) => o.tarih)).toEqual(['2026-12-01', '2026-12-08', '2026-12-15']);
    expect(olaylar[0].durum).toBe('yapildi');
    expect(olaylar[0].otomatik).toBe(true);
    expect(olaylar[2].durum).toBe('planli');
  });

  it('otomatik onay kapalıyken geçmiş dersler planlı kalır', () => {
    const v = veri({ ogrenciler: [ogrenci()], program: [satir()] });
    v.ayarlar.otomatikYapildi = false;
    expect(dersOlaylari(v, '2026-12-01', '2026-12-01', BUGUN)[0].durum).toBe('planli');
  });

  it('ayrılan öğrencinin dersleri ayrılıştan sonra görünmez', () => {
    const v = veri({ ogrenciler: [ogrenci({ ayrilisTarihi: '2026-12-05' })], program: [satir()] });
    expect(dersOlaylari(v, '2026-11-30', '2026-12-20', BUGUN).map((o) => o.tarih)).toEqual(['2026-12-01']);
  });

  it('kayıtlı iptal durumu korunur ve telafi listesine girer', () => {
    const v = veri({
      ogrenciler: [ogrenci()],
      program: [satir()],
      dersler: [
        { id: olayAnahtari('s1', '2026-12-08'), ogrenciId: 'a', programId: 's1', tarih: '2026-12-08', saat: '17:00', sureDk: 90, tur: 'ders', durum: 'ogretmen_iptal', telafi: 'gerekli' },
      ],
    });
    expect(gununDersleri(v, '2026-12-08', BUGUN)[0].durum).toBe('ogretmen_iptal');
    expect(telafiBekleyenler(v)).toHaveLength(1);
  });

  it('çakışmaları bulur', () => {
    const v = veri({ ogrenciler: [ogrenci()], program: [satir()] });
    expect(programCakismasi(v, 2, '18:00', 60, BUGUN)).toHaveLength(1);
    expect(programCakismasi(v, 2, '18:30', 60, BUGUN)).toHaveLength(0);
    expect(programCakismasi(v, 3, '17:00', 60, BUGUN)).toHaveLength(0);
    expect(programCakismasi(v, 2, '17:00', 60, BUGUN, 's1')).toHaveLength(0);
  });

  it('boş saatleri hesaplar', () => {
    const v = veri({ ogrenciler: [ogrenci()], program: [satir({ gun: 2, saat: '17:00', sureDk: 90 })] });
    const sonuc = bosSaatler(v, '2026-12-14', BUGUN);
    const sali = sonuc.find((g) => g.gun === 2)!;
    // 16:00-21:00 arası, 17:00-18:30 dolu -> 16:00-17:00 ve 18:30-21:00
    expect(sali.araliklar).toEqual([
      { bas: '16:00', bit: '17:00' },
      { bas: '18:30', bit: '21:00' },
    ]);
  });

  it('haftalık yükü hesaplar', () => {
    const v = veri({
      ogrenciler: [ogrenci()],
      program: [satir(), satir({ id: 's2', gun: 4, sureDk: 60 }), satir({ id: 's3', gun: 7, tur: 'kocluk', sureDk: 60 })],
    });
    expect(haftalikYuk(v, BUGUN)).toEqual({ ders: 150, kocluk: 60 });
  });
});

describe('ödeme hesabı', () => {
  it('saatlik ücret: yapılan ders × süre', () => {
    const v = veri({ ogrenciler: [ogrenci()], program: [satir()] });
    // 1 ve 8 Aralık yapıldı (2 × 1,5 saat × 1000) = 3000
    const h = ogrenciHesabi(v, 'a', BUGUN);
    expect(h.toplamTahakkuk).toBe(3000);
    expect(h.bakiye).toBe(3000);
  });

  it('ödeme bakiyeden düşer, iptal edilen ders ücretlenmez', () => {
    const v = veri({
      ogrenciler: [ogrenci()],
      program: [satir()],
      dersler: [
        { id: olayAnahtari('s1', '2026-12-08'), ogrenciId: 'a', programId: 's1', tarih: '2026-12-08', saat: '17:00', sureDk: 90, tur: 'ders', durum: 'ogrenci_iptal' },
      ],
      odemeler: [{ id: 'o1', ogrenciId: 'a', tarih: '2026-12-02', tutar: 1000, yontem: 'nakit' }],
    });
    const h = ogrenciHesabi(v, 'a', BUGUN);
    expect(h.toplamTahakkuk).toBe(1500);
    expect(h.bakiye).toBe(500);
  });

  it('son dakika iptali ücretli işaretlenirse ücretlenir', () => {
    const v = veri({
      ogrenciler: [ogrenci()],
      program: [satir()],
      dersler: [
        { id: olayAnahtari('s1', '2026-12-08'), ogrenciId: 'a', programId: 's1', tarih: '2026-12-08', saat: '17:00', sureDk: 90, tur: 'ders', durum: 'ogrenci_iptal', ucretli: true },
      ],
    });
    expect(ogrenciHesabi(v, 'a', BUGUN).toplamTahakkuk).toBe(3000);
  });

  it('ders başı ücret', () => {
    const v = veri({ ogrenciler: [ogrenci({ ucret: { tip: 'ders_basi', tutar: 1200 } })], program: [satir()] });
    expect(ogrenciHesabi(v, 'a', BUGUN).toplamTahakkuk).toBe(2400);
  });

  it('aylık ücret başlangıç gününden itibaren her ay işlenir', () => {
    const v = veri({ ogrenciler: [ogrenci({ ucret: { tip: 'aylik', tutar: 6000 }, baslangic: '2026-10-15' })] });
    // 15 Ekim, 15 Kasım (15 Aralık henüz gelmedi)
    expect(ogrenciHesabi(v, 'a', BUGUN).toplamTahakkuk).toBe(12000);
  });

  it('paket: 4 derslik paket, 5. derste yeni paket', () => {
    const v = veri({
      ogrenciler: [ogrenci({ ucret: { tip: 'paket', tutar: 6000, paketDersSayisi: 4 }, baslangic: '2026-11-02' })],
      program: [satir({ baslangic: '2026-11-02' })], // Salı: 3,10,17,24 Kas, 1,8 Ara = 6 ders
    });
    const h = ogrenciHesabi(v, 'a', BUGUN);
    expect(h.paket).toEqual({ boyut: 4, paketSayisi: 2, kullanilan: 2, kalan: 2 });
    expect(h.toplamTahakkuk).toBe(12000);
  });

  it('paket: hiç ders yokken ilk paket başlangıçta işlenir', () => {
    const v = veri({ ogrenciler: [ogrenci({ ucret: { tip: 'paket', tutar: 6000, paketDersSayisi: 4 }, baslangic: '2026-12-12' })] });
    const h = ogrenciHesabi(v, 'a', BUGUN);
    expect(h.paket?.kalan).toBe(4);
    expect(h.toplamTahakkuk).toBe(6000);
  });

  it('koçluk ücreti ayrıca aylık işlenir, koçluk görüşmeleri ders gibi ücretlenmez', () => {
    const v = veri({
      ogrenciler: [ogrenci({ kocluk: { aktif: true, aylikUcret: 3000, baslangic: '2026-11-30', alan: 'SAY' } })],
      program: [satir(), satir({ id: 'k1', gun: 7, tur: 'kocluk', sureDk: 60 })],
    });
    const h = ogrenciHesabi(v, 'a', BUGUN);
    expect(h.toplamTahakkuk).toBe(3000 + 3000);
  });

  it('ertelenen ders ücretlenmez, telafisi yapılınca ücretlenir', () => {
    const v = veri({
      ogrenciler: [ogrenci()],
      program: [satir()],
      dersler: [
        { id: olayAnahtari('s1', '2026-12-08'), ogrenciId: 'a', programId: 's1', tarih: '2026-12-08', saat: '17:00', sureDk: 90, tur: 'ders', durum: 'ertelendi', telafi: 'gerekli', telafiDersId: 't1' },
        { id: 't1', ogrenciId: 'a', tarih: '2026-12-10', saat: '18:00', sureDk: 90, tur: 'ders', durum: 'planli', ekDers: true, yerineGectigiDersId: olayAnahtari('s1', '2026-12-08') },
      ],
    });
    expect(ogrenciHesabi(v, 'a', BUGUN).toplamTahakkuk).toBe(3000);
    expect(telafiBekleyenler(v)).toHaveLength(0);
  });

  it('aylık rapor', () => {
    const v = veri({
      ogrenciler: [ogrenci()],
      program: [satir()],
      odemeler: [{ id: 'o1', ogrenciId: 'a', tarih: '2026-12-02', tutar: 1000, yontem: 'nakit' }],
    });
    const r = aylikRapor(v, '2026-12', BUGUN);
    expect(r.dersSayisi).toBe(2);
    expect(r.dersDakika).toBe(180);
    expect(r.tahsilat).toBe(1000);
    expect(r.tahakkuk).toBe(3000);
  });
});

describe('koçluk', () => {
  it('net hesabı: 4 yanlış 1 doğruyu götürür', () => {
    expect(net({ dogru: 30, yanlis: 8 })).toBe(28);
    expect(net({ dogru: 10, yanlis: 1 })).toBe(9.75);
    const bolumler = denemeBolumleri('TYT', 'SAY');
    expect(bolumler.reduce((t, b) => t + b.soru, 0)).toBe(120);
    expect(toplamNet({ bolumler: bolumler.map((b) => ({ ...b, dogru: 10, yanlis: 4 })) })).toBe(36);
  });
  it('net eğilimi', () => {
    const d = (n: number) => ({ id: '', ogrenciId: '', tarih: '', ad: '', tur: 'TYT' as const, bolumler: [{ ad: 'x', soru: 120, dogru: n, yanlis: 0 }] });
    expect(netEgilimi([d(70), d(75), d(80)])).toEqual({ son: 80, onceki: 75, fark: 5, ortalama: 75, enYuksek: 80 });
  });
});

describe('örnek veri', () => {
  it('8 öğrenci ve haftada 13 saat ders içerir', () => {
    const v = ornekVeri(BUGUN);
    expect(v.ogrenciler).toHaveLength(8);
    expect(haftalikYuk(v, BUGUN).ders).toBe(13 * 60);
    // Tüm hesaplar hatasız çalışır
    for (const o of v.ogrenciler) expect(Number.isFinite(ogrenciHesabi(v, o.id, BUGUN).bakiye)).toBe(true);
  });
});
