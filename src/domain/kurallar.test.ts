import { describe, expect, it } from 'vitest';
import { bosVeri } from '../store/depo';
import type { DersKaydi, Ogrenci, ProgramSatiri, Veri } from './types';
import { tl, tutarOku, tutarYaz } from '../lib/para';
import { waNumarasi } from '../lib/telefon';
import { googleTakvimLinki, programIcs } from '../lib/takvim';
import { bosSaatler, telafiBekleyenler } from './program';
import { ogrenciHesabi } from './hesap';
import { ayrilincaKapananSaatler, ogrenciyiDuzenle, ogrenciyiGeriDondur } from './donemler';
import { dersHatirlatmaMesaji, dersSonrasiMesaji, odemeHatirlatmaMesaji } from './mesajlar';
import { iletisim } from './ogrenci';
import { odemeTutariHatasi } from './odeme';

/*
 * Kod incelemesinde bulunan hataların geri dönüş testleri.
 * 2026-12-08 Salı, 2026-12-12 Cumartesi, 2026-12-14 Pazartesi.
 */

const BUGUN = '2026-12-12';

const ogrenci = (p: Partial<Ogrenci> = {}): Ogrenci => ({
  id: 'a',
  ad: 'Ali Veli',
  sinif: '11',
  renk: '#000',
  ucret: { tip: 'saatlik', tutar: 1000 },
  baslangic: '2026-11-30',
  olusturma: '',
  ...p,
});
const satir = (p: Partial<ProgramSatiri> = {}): ProgramSatiri => ({
  id: 's1', ogrenciId: 'a', gun: 2, saat: '17:00', sureDk: 90, tur: 'ders', baslangic: '2026-11-30', ...p,
});
const kayit = (p: Partial<DersKaydi> & Pick<DersKaydi, 'id' | 'tarih' | 'durum'>): DersKaydi => ({
  ogrenciId: 'a', saat: '17:00', sureDk: 90, tur: 'ders', ...p,
});
const veri = (p: Partial<Veri> = {}): Veri => ({ ...bosVeri(), ...p });

describe('para', () => {
  it('eksi sıfır yazılmaz', () => {
    expect(tl(-0)).toBe('0 TL');
    expect(tl(-0.001)).toBe('0 TL');
  });
  it('virgülle yazılan binlik bin katı küçük okunmaz', () => {
    expect(tutarOku('1,500')).toBe(1500);
    expect(tutarOku('12,500,000')).toBe(12_500_000);
    expect(tutarOku('0,500')).toBe(0.5);
    expect(tutarOku('1500,5')).toBe(1500.5);
  });
  it('kutuya yazılan tutar geri okununca aynı kalır', () => {
    for (const t of [0, 750, 1500, 562.5, 10_500, 1234.56, 1_250_000]) expect(tutarOku(tutarYaz(t))).toBe(t);
  });
  it('ödeme tutarı denetimi', () => {
    expect(odemeTutariHatasi('')).toBe('Tutarı yazın');
    expect(odemeTutariHatasi('abc')).toMatch(/rakamla/);
    expect(odemeTutariHatasi('0')).toMatch(/sıfırdan büyük/);
    expect(odemeTutariHatasi('1.500')).toBeNull();
  });
});

describe('iletişim', () => {
  it('hem ülke kodu hem sıfırla yazılan numara çalışır', () => {
    expect(waNumarasi('+90 0532 123 45 67')).toBe('905321234567');
  });
  it('önce geçerli veli numarası, yoksa öğrencininki', () => {
    expect(iletisim(ogrenci({ veliTelefon: '0532 123 45 67', telefon: '0533 123 45 67' }))?.kime).toBe('veli');
    expect(iletisim(ogrenci({ veliTelefon: '123', telefon: '0533 123 45 67' }))?.kime).toBe('ogrenci');
    expect(iletisim(ogrenci())).toBeNull();
  });
});

describe('mesajlar', () => {
  it('ders sonrası mesajı dersin gerçek gününü yazar', () => {
    const m = (tarih: string) => dersSonrasiMesaji({ ogrenci: ogrenci(), ogretmen: '', tarih, bugunT: BUGUN, saat: 12 });
    expect(m('2026-12-12')).toContain('Bugün Ali ile dersimizi yaptık.');
    expect(m('2026-12-11')).toContain('Dün Ali ile');
    expect(m('2026-12-08')).toContain('8 Aralık Salı günü Ali ile');
  });
  it('öğrencinin kendisine giden mesajda ondan üçüncü kişi gibi söz edilmez', () => {
    const o = ogrenci({ telefon: '0533 123 45 67', veliAdi: 'Murat Bey' });
    const m = dersSonrasiMesaji({ ogrenci: o, ogretmen: '', tarih: BUGUN, bugunT: BUGUN, saat: 12 });
    expect(m).toContain('Merhaba Ali,');
    expect(m).toContain('Bugün dersimizi yaptık.');
    expect(odemeHatirlatmaMesaji({ ogrenci: o, ogretmen: '', tutar: 500 })).toContain('Ders ücretiyle');
  });
  it('hatırlatma yarını ve bugünü söyler', () => {
    const m = (tarih: string) => dersHatirlatmaMesaji({ ogrenci: ogrenci(), ogretmen: '', tarih, saat: '17:00', bugunT: BUGUN });
    expect(m('2026-12-13')).toContain("Yarın saat 17:00'deki dersimizi");
    expect(m('2026-12-12')).toContain('Bugün saat');
  });
});

describe('takvim dosyası', () => {
  const ics = (v: { s?: Partial<ProgramSatiri>; o?: Partial<Ogrenci>; tatiller?: Veri['tatiller'] }) =>
    programIcs({ program: [satir(v.s)], ogrenciler: [ogrenci(v.o)], bugunT: BUGUN, tatiller: v.tatiller });

  it('gece yarısını geçen ders ertesi gün biter', () => {
    const m = ics({ s: { saat: '23:00', sureDk: 90 } });
    expect(m).toContain('DTSTART;TZID=Europe/Istanbul:20261208T230000');
    expect(m).toContain('DTEND;TZID=Europe/Istanbul:20261209T003000');
  });
  it('hiçbir satır 75 baytı geçmez ve katlanan yazı bozulmaz', () => {
    const ad = 'Şükrü Çağrı Öğütçüoğlu Işıklıçeşme Güğümcügil Ağırbaşlıoğlu';
    const m = ics({ o: { ad } });
    for (const s of m.split('\r\n')) expect(new TextEncoder().encode(s).length).toBeLessThanOrEqual(75);
    expect(m.replace(/\r\n /g, '')).toContain(`SUMMARY:Ders: ${ad}`);
  });
  it('tatile gelen dersler atlanır', () => {
    const m = ics({ tatiller: [{ id: 't', ad: 'Ara tatil', bas: '2026-12-14', bit: '2026-12-23' } as Veri['tatiller'][number]] });
    expect(m).toContain('EXDATE;TZID=Europe/Istanbul:20261215T170000');
    expect(m).toContain('EXDATE;TZID=Europe/Istanbul:20261222T170000');
    expect(m).not.toContain('20261229T170000');
  });
  it('sınıfı "Diğer" olan öğrenci doğru yazılır, bitiş günü dahildir', () => {
    const m = ics({ o: { sinif: 'diger' }, s: { bitis: '2026-12-22' } });
    expect(m).toContain('DESCRIPTION:Diğer');
    expect(m).toContain('UNTIL=20261222T205959Z');
  });
  it('Google bağlantısı bitiş gününü taşır', () => {
    const l = googleTakvimLinki({ baslik: 'Ders', tarih: '2026-12-15', saat: '17:00', sureDk: 60, haftalik: true, bitis: '2026-12-22' });
    expect(new URL(l).searchParams.get('recur')).toBe('RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20261222T205959Z');
  });
});

describe('boş saatler', () => {
  const gun = (v: Veri, g: number, simdi = 0, bugunT = BUGUN) =>
    bosSaatler(v, '2026-12-14', bugunT, undefined, 60, simdi).find((x) => x.gun === g)!.araliklar;

  it('çalışma saatinden sonraki ders ters ya da uzamış aralık üretmez', () => {
    const v = veri({ ogrenciler: [ogrenci()], program: [satir({ saat: '22:00', sureDk: 60 })] });
    expect(gun(v, 2)).toEqual([{ bas: '16:00', bit: '21:00' }]);
  });
  it('tatil günü boş görünmez', () => {
    const v = veri({ tatiller: [{ id: 't', ad: 'Tatil', bas: '2026-12-15', bit: '2026-12-15' } as Veri['tatiller'][number]] });
    expect(gun(v, 2)).toEqual([]);
    expect(gun(v, 3)).toHaveLength(1);
  });
  it('bugünün geçmiş saatleri önerilmez', () => {
    expect(gun(veri(), 1, 17 * 60 + 5, '2026-12-14')).toEqual([{ bas: '17:15', bit: '21:00' }]);
    expect(gun(veri(), 1, 20 * 60 + 30, '2026-12-14')).toEqual([]);
  });
});

describe('telafi listesi', () => {
  it('telafisi de iptal olan ders listede bir kez görünür', () => {
    const v = veri({
      ogrenciler: [ogrenci()],
      dersler: [
        kayit({ id: 'x', tarih: '2026-12-01', durum: 'ogrenci_iptal', ekDers: true, telafi: 'gerekli', telafiDersId: 'y' }),
        kayit({ id: 'y', tarih: '2026-12-03', durum: 'ogrenci_iptal', ekDers: true, telafi: 'gerekli', yerineGectigiDersId: 'x' }),
      ],
    });
    expect(telafiBekleyenler(v).map((x) => x.id)).toEqual(['y']);
  });
});

describe('öğrenci bilgilerini düzenleme', () => {
  const kocluk = { aktif: true, aylikUcret: 3000, baslangic: '2026-11-30', alan: 'SAY' as const };

  it('başlangıç günü geriye alınınca aradaki dersler de sayılır', () => {
    const v0 = veri({ ogrenciler: [ogrenci()], program: [satir()] });
    expect(ogrenciHesabi(v0, 'a', BUGUN).toplamTahakkuk).toBe(3000);
    const v = ogrenciyiDuzenle(v0, 'a', { baslangic: '2026-11-16' }, BUGUN); // + 17 ve 24 Kasım
    expect(v.program[0].baslangic).toBe('2026-11-16');
    expect(ogrenciHesabi(v, 'a', BUGUN).toplamTahakkuk).toBe(6000);
  });
  it('aynı gün başlayan koçluk da yeni güne taşınır', () => {
    const v0 = veri({ ogrenciler: [ogrenci({ kocluk })] });
    const v = ogrenciyiDuzenle(v0, 'a', { baslangic: '2026-12-10' }, BUGUN);
    expect(v.ogrenciler[0].kocluk?.baslangic).toBe('2026-12-10');
  });
  it('koçluk kapanınca yalnızca koçluk saatleri programdan kalkar', () => {
    const v0 = veri({ ogrenciler: [ogrenci({ kocluk })], program: [satir(), satir({ id: 'k', gun: 7, tur: 'kocluk' })] });
    const v = ogrenciyiDuzenle(v0, 'a', { kocluk: { ...kocluk, aktif: false } }, BUGUN);
    expect(v.program.find((s) => s.id === 'k')?.bitis).toBe('2026-12-11');
    expect(v.program.find((s) => s.id === 's1')?.bitis).toBeUndefined();
  });
});

describe('geri dönen öğrenci', () => {
  const ayrilan = () =>
    veri({
      ogrenciler: [ogrenci({ ayrilisTarihi: '2026-12-02' })],
      program: [satir({ bitis: '2026-12-02' }), satir({ id: 'eski', gun: 5, bitis: '2026-11-30' })],
    });

  it('yalnızca ayrılırken kapanan saatler sorulur', () => {
    expect(ayrilincaKapananSaatler(ayrilan(), 'a').map((s) => s.id)).toEqual(['s1']);
  });
  it('istenirse eski saatler dönüş gününden başlar, aradaki dersler ücretlenmez', () => {
    const v = ogrenciyiGeriDondur(ayrilan(), 'a', BUGUN, true, () => 'yeni');
    expect(v.program.find((s) => s.id === 'yeni')).toMatchObject({ gun: 2, baslangic: BUGUN, bitis: undefined });
    expect(ogrenciHesabi(v, 'a', '2026-12-16').toplamTahakkuk).toBe(3000); // 1 ve 15 Aralık; 8 Aralık yok
  });
  it('istenmezse program boş kalır', () => {
    const v = ogrenciyiGeriDondur(ayrilan(), 'a', BUGUN, false, () => 'yeni');
    expect(v.program).toHaveLength(2);
    expect(v.ogrenciler[0].ayrilisTarihi).toBeUndefined();
  });
});
