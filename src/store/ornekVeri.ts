import type { Deneme, DersKaydi, Gun, Ogrenci, ProgramSatiri, Veri } from '../domain/types';
import { ayEkle, gunEkle, haftaBasi, haftaninGunu } from '../lib/tarih';
import { bosVeri } from './depo';
import { olayAnahtari } from '../domain/program';
import { denemeBolumleri } from '../domain/kocluk';
import { ogrenciHesabi } from '../domain/hesap';

/**
 * Uygulamayı denemek için örnek veriler. İsimler uydurmadır.
 * 8 öğrenci, haftada 13 saat ders, 3 koçluk öğrencisi.
 */
export function ornekVeri(bugunT: string): Veri {
  const v = bosVeri();
  const baslangic = gunEkle(haftaBasi(bugunT), -7 * 10); // 10 hafta önce pazartesi
  const olus = new Date().toISOString();

  const ogr = (
    id: string,
    ad: string,
    sinif: Ogrenci['sinif'],
    renk: string,
    ucret: Ogrenci['ucret'],
    veliAdi: string,
    extra: Partial<Ogrenci> = {},
  ): Ogrenci => ({
    id,
    ad,
    sinif,
    renk,
    ucret,
    veliAdi,
    veliTelefon: '0532 000 00 00',
    baslangic,
    olusturma: olus,
    ...extra,
  });

  v.ogrenciler = [
    ogr('ornek-elif', 'Elif Kaya', '12', '#2446A6', { tip: 'saatlik', tutar: 1000 }, 'Sema Hanım', {
      kocluk: { aktif: true, aylikUcret: 3000, baslangic, alan: 'SAY', hedef: 'Tıp Fakültesi', hedefTytNet: 95, hedefAytNet: 65 },
      okul: 'Anadolu Lisesi',
    }),
    ogr('ornek-mehmet', 'Mehmet Demir', '11', '#0F766E', { tip: 'ders_basi', tutar: 1200 }, 'Ali Bey'),
    ogr('ornek-zeynep', 'Zeynep Arslan', '10', '#9333EA', { tip: 'aylik', tutar: 6000 }, 'Hülya Hanım'),
    ogr('ornek-can', 'Can Yıldız', '12', '#B45309', { tip: 'paket', tutar: 6000, paketDersSayisi: 4 }, 'Murat Bey', {
      kocluk: { aktif: true, aylikUcret: 2500, baslangic, alan: 'EA', hedef: 'Hukuk', hedefTytNet: 85, hedefAytNet: 55 },
    }),
    ogr('ornek-ayse', 'Ayşe Çelik', '9', '#BE185D', { tip: 'saatlik', tutar: 900 }, 'Fatma Hanım'),
    ogr('ornek-burak', 'Burak Şahin', '11', '#1D4ED8', { tip: 'saatlik', tutar: 1000 }, 'Kemal Bey'),
    ogr('ornek-deniz', 'Deniz Aydın', 'mezun', '#047857', { tip: 'ders_basi', tutar: 1000 }, 'Deniz', {
      kocluk: { aktif: true, aylikUcret: 3000, baslangic, alan: 'SAY', hedef: 'Bilgisayar Mühendisliği', hedefTytNet: 100, hedefAytNet: 60 },
      veliTelefon: undefined,
      telefon: '0533 000 00 00',
    }),
    ogr('ornek-ece', 'Ece Koç', '10', '#7C2D12', { tip: 'saatlik', tutar: 900 }, 'Selin Hanım'),
  ];

  const s = (id: string, ogrenciId: string, gun: Gun, saat: string, sureDk: number, tur: ProgramSatiri['tur'] = 'ders'): ProgramSatiri => ({
    id,
    ogrenciId,
    gun,
    saat,
    sureDk,
    tur,
    baslangic,
  });

  v.program = [
    s('p-elif-1', 'ornek-elif', 2, '17:00', 90),
    s('p-elif-2', 'ornek-elif', 6, '10:00', 90),
    s('p-elif-k', 'ornek-elif', 7, '11:00', 60, 'kocluk'),
    s('p-mehmet', 'ornek-mehmet', 4, '18:00', 90),
    s('p-zeynep-1', 'ornek-zeynep', 1, '17:00', 60),
    s('p-zeynep-2', 'ornek-zeynep', 3, '17:00', 60),
    s('p-can', 'ornek-can', 5, '18:00', 120),
    s('p-can-k', 'ornek-can', 7, '13:00', 60, 'kocluk'),
    s('p-ayse', 'ornek-ayse', 2, '19:00', 60),
    s('p-burak', 'ornek-burak', 1, '19:00', 90),
    s('p-deniz', 'ornek-deniz', 6, '14:00', 60),
    s('p-deniz-k', 'ornek-deniz', 7, '15:00', 60, 'kocluk'),
    s('p-ece', 'ornek-ece', 4, '16:00', 60),
  ];

  // Geçen hafta birkaç olay: bir iptal (telafi gerekli), bir ertelenmiş ders, konu/ödev notları
  const gecenHafta = gunEkle(haftaBasi(bugunT), -7);
  const tarihGun = (pazartesi: string, gun: number) => gunEkle(pazartesi, gun - 1);
  const dersler: DersKaydi[] = [];

  const mehmetIptal = tarihGun(gecenHafta, 4);
  dersler.push({
    id: olayAnahtari('p-mehmet', mehmetIptal),
    ogrenciId: 'ornek-mehmet',
    programId: 'p-mehmet',
    tarih: mehmetIptal,
    saat: '18:00',
    sureDk: 90,
    tur: 'ders',
    durum: 'ogrenci_iptal',
    telafi: 'gerekli',
    not: 'Hastaydı',
  });

  const elifGecen = tarihGun(gecenHafta, 2);
  dersler.push({
    id: olayAnahtari('p-elif-1', elifGecen),
    ogrenciId: 'ornek-elif',
    programId: 'p-elif-1',
    tarih: elifGecen,
    saat: '17:00',
    sureDk: 90,
    tur: 'ders',
    durum: 'yapildi',
    konular: ['ayt|Limit ve Türev|Türev'],
    konu: 'zincir kuralı',
    odev: 'Kitap s. 112-118',
  });

  const zeynepGecen = tarihGun(gecenHafta, 1);
  dersler.push({
    id: olayAnahtari('p-zeynep-1', zeynepGecen),
    ogrenciId: 'ornek-zeynep',
    programId: 'p-zeynep-1',
    tarih: zeynepGecen,
    saat: '17:00',
    sureDk: 60,
    tur: 'ders',
    durum: 'yapildi',
    konu: 'Fonksiyonlar: tanım ve görüntü kümesi',
    odev: '20 soru test',
  });

  // Ders hafızası ve gelişim raporu için: önceki haftalarda işlenen konular ve ödevler
  const notlu = (programId: string, haftaOnce: number, p: Pick<DersKaydi, 'konular' | 'konu' | 'odev' | 'odevDurumu'>) => {
    const s = v.program.find((x) => x.id === programId)!;
    const tarih = tarihGun(gunEkle(haftaBasi(bugunT), -7 * haftaOnce), s.gun);
    dersler.push({ id: olayAnahtari(s.id, tarih), ogrenciId: s.ogrenciId, programId: s.id, tarih, saat: s.saat, sureDk: s.sureDk, tur: s.tur, durum: 'yapildi', ...p });
  };
  notlu('p-elif-1', 3, { konular: ['ayt|Limit ve Türev|Limit'], odev: 'Kitap s. 84-90', odevDurumu: 'yapti' });
  notlu('p-elif-1', 2, { konular: ['ayt|Limit ve Türev|Süreklilik'], odev: 'Kitap s. 96-101', odevDurumu: 'yarim' });
  notlu('p-elif-2', 2, { konular: ['ayt|Limit ve Türev|Türev'], konu: 'türev alma kuralları', odev: '40 soru test', odevDurumu: 'yapti' });
  notlu('p-elif-2', 1, { konular: ['ayt|Limit ve Türev|Türev'], konu: 'soru çözümü', odev: 'Kitap s. 119-124' });
  notlu('p-can', 1, { konular: ['tyt|Problemler|Yaş Problemleri', 'tyt|Problemler|İşçi - Havuz Problemleri'], odev: '50 problem' });
  notlu('p-ayse', 1, { konular: ['sinif-9|Sayılar|Köklü İfadeler'], odev: 'Test 7 ve 8' });
  notlu('p-burak', 1, { konu: 'Trigonometri tekrarı', odev: 'Kitap s. 60-64' });
  notlu('p-deniz', 1, { konular: ['tyt|TYT Geometri|Çember ve Daire'], odev: '30 soru test' });
  notlu('p-ece', 1, { konu: 'Yazılıya hazırlık' });
  v.dersler = dersler;

  // Ödemeler: çoğu ödemiş, birkaçının borcu var
  const odeme = (ogrenciId: string, tarih: string, tutar: number, yontem: 'nakit' | 'havale' = 'nakit') => ({
    id: `od-${ogrenciId}-${tarih}`,
    ogrenciId,
    tarih,
    tutar,
    yontem,
  });
  const ay1 = ayEkle(baslangic, 1);
  const ay2 = ayEkle(baslangic, 2);
  v.odemeler = [
    odeme('ornek-elif', ay1, 12000 + 3000, 'havale'),
    odeme('ornek-elif', ay2, 12000 + 3000, 'havale'),
    odeme('ornek-mehmet', ay1, 4800),
    odeme('ornek-mehmet', ay2, 4800),
    odeme('ornek-zeynep', baslangic, 6000, 'havale'),
    odeme('ornek-zeynep', ay1, 6000, 'havale'),
    odeme('ornek-can', baslangic, 6000),
    odeme('ornek-can', gunEkle(baslangic, 28), 6000 + 2500),
    odeme('ornek-can', gunEkle(baslangic, 56), 6000 + 2500),
    odeme('ornek-ayse', ay1, 3600),
    odeme('ornek-ayse', ay2, 3600),
    odeme('ornek-burak', ay1, 6000),
    odeme('ornek-deniz', ay1, 4000 + 3000),
    odeme('ornek-deniz', ay2, 4000 + 3000),
    odeme('ornek-ece', ay1, 3600),
    odeme('ornek-ece', ay2, 3600),
  ].filter((o) => o.tarih <= bugunT);

  // Denemeler
  const deneme = (id: string, ogrenciId: string, gunOnce: number, ad: string, tur: 'TYT' | 'AYT', alan: 'SAY' | 'EA', dogrular: number[], yanlislar: number[]): Deneme => {
    const bolumler = denemeBolumleri(tur, alan).map((b, i) => ({ ...b, dogru: dogrular[i] ?? 0, yanlis: yanlislar[i] ?? 0 }));
    return { id, ogrenciId, tarih: gunEkle(bugunT, -gunOnce), ad, tur, bolumler };
  };
  v.denemeler = [
    deneme('dn-e1', 'ornek-elif', 56, 'Özdebir TYT 1', 'TYT', 'SAY', [28, 12, 26, 12], [8, 5, 8, 4]),
    deneme('dn-e2', 'ornek-elif', 35, '3D TYT 2', 'TYT', 'SAY', [30, 13, 29, 13], [6, 4, 7, 4]),
    deneme('dn-e3', 'ornek-elif', 14, 'Limit TYT 3', 'TYT', 'SAY', [31, 14, 32, 14], [5, 4, 5, 3]),
    deneme('dn-e4', 'ornek-elif', 5, 'Özdebir TYT 4', 'TYT', 'SAY', [33, 14, 33, 15], [5, 3, 4, 3]),
    deneme('dn-e5', 'ornek-elif', 21, 'Limit AYT 1', 'AYT', 'SAY', [24, 7, 6, 6], [8, 3, 4, 3]),
    deneme('dn-e6', 'ornek-elif', 7, '3D AYT 2', 'AYT', 'SAY', [27, 8, 7, 7], [6, 3, 3, 2]),
    deneme('dn-c1', 'ornek-can', 30, 'Özdebir TYT 1', 'TYT', 'EA', [30, 14, 18, 8], [6, 4, 9, 6]),
    deneme('dn-c2', 'ornek-can', 9, '3D TYT 2', 'TYT', 'EA', [32, 15, 17, 9], [5, 3, 10, 5]),
    deneme('dn-d1', 'ornek-deniz', 40, 'Limit TYT 1', 'TYT', 'SAY', [26, 10, 30, 14], [9, 6, 5, 3]),
    deneme('dn-d2', 'ornek-deniz', 20, 'Özdebir TYT 2', 'TYT', 'SAY', [27, 11, 32, 15], [8, 5, 4, 3]),
    deneme('dn-d3', 'ornek-deniz', 6, '3D TYT 3', 'TYT', 'SAY', [26, 11, 34, 15], [9, 6, 3, 2]),
  ];

  const yanlislar: Record<string, string[]> = {
    'dn-e2': ['tyt|Problemler|Hareket Problemleri', 'tyt|TYT Geometri|Çember ve Daire', 'tyt|Sayılar ve Cebir|Köklü Sayılar'],
    'dn-e3': ['tyt|Problemler|Hareket Problemleri', 'tyt|TYT Geometri|Katı Cisimler'],
    'dn-e4': ['tyt|Problemler|Hareket Problemleri', 'tyt|TYT Geometri|Çember ve Daire'],
    'dn-e5': ['ayt|Trigonometri|Trigonometrik Denklemler', 'ayt|İntegral|Belirsiz İntegral'],
    'dn-e6': ['ayt|Trigonometri|Trigonometrik Denklemler'],
    'dn-c1': ['tyt|Problemler|Yaş Problemleri', 'tyt|Problemler|İşçi - Havuz Problemleri'],
    'dn-c2': ['tyt|Problemler|İşçi - Havuz Problemleri', 'tyt|Sayma, Olasılık ve Veri|Olasılık'],
  };
  v.denemeler = v.denemeler.map((d) => (yanlislar[d.id] ? { ...d, yanlisKonular: yanlislar[d.id] } : d));

  const buHafta = haftaBasi(bugunT);
  v.hedefler = [
    { id: 'h-e1', ogrenciId: 'ornek-elif', hafta: buHafta, metin: 'Türev konu tekrarı', tamam: true },
    { id: 'h-e2', ogrenciId: 'ornek-elif', hafta: buHafta, metin: 'Paragraf sorusu', hedefSoru: 200, cozulenSoru: 140, tamam: false },
    { id: 'h-e3', ogrenciId: 'ornek-elif', hafta: buHafta, metin: '1 TYT denemesi', tamam: haftaninGunu(bugunT) >= 5 },
    { id: 'h-c1', ogrenciId: 'ornek-can', hafta: buHafta, metin: 'Problemler: yaş ve işçi', hedefSoru: 150, cozulenSoru: 60, tamam: false },
    { id: 'h-c2', ogrenciId: 'ornek-can', hafta: buHafta, metin: 'Tarih-1 tekrar', tamam: false },
    { id: 'h-d1', ogrenciId: 'ornek-deniz', hafta: buHafta, metin: 'Paragraf sorusu', hedefSoru: 250, cozulenSoru: 250, tamam: true },
  ];

  v.gorusmeler = [
    { id: 'g-e1', ogrenciId: 'ornek-elif', tarih: gunEkle(haftaBasi(bugunT), -1), notlar: 'Deneme kaygısı konuştuk. Sabah 1 saat paragraf + akşam türev. Uyku düzenine dikkat.', moral: 2 },
    { id: 'g-c1', ogrenciId: 'ornek-can', tarih: gunEkle(haftaBasi(bugunT), -1), notlar: 'Problemlerde zorlanıyor; her gün 30 problem. Edebiyat iyi gidiyor.', moral: 3 },
  ];

  v.konuDurumlari = {
    'ornek-elif': {
      'ayt|Limit ve Türev|Limit': 'tamam',
      'ayt|Limit ve Türev|Süreklilik': 'tamam',
      'ayt|Limit ve Türev|Türev': 'calisiliyor',
      'tyt|Sayılar ve Cebir|Temel Kavramlar': 'tamam',
      'tyt|Sayılar ve Cebir|Üslü Sayılar': 'tamam',
      'tyt|Sayılar ve Cebir|Köklü Sayılar': 'tekrar',
      'sinif-12|Türev|Limit': 'tamam',
      'sinif-12|Türev|Türev Alma Kuralları': 'calisiliyor',
    },
  };

  v.ayarlar = {
    ogretmenAdi: '',
    yaziBoyutu: 'buyuk',
    otomatikYapildi: true,
    ilkKurulumTamam: true,
    ornekVeri: true,
    sinavTarihi: '2027-06-19',
  };

  // Gerçekçi bir görünüm için: iki öğrenci dışında herkes hesabını kapatmış olsun
  const bekleyenler = new Set(['ornek-burak', 'ornek-zeynep']);
  for (const o of v.ogrenciler) {
    if (bekleyenler.has(o.id)) continue;
    const kalan = ogrenciHesabi(v, o.id, bugunT).bakiye;
    if (kalan > 0) v.odemeler.push(odeme(o.id, gunEkle(bugunT, -2 - (o.ad.length % 4)), kalan, o.ad.length % 2 ? 'nakit' : 'havale'));
  }
  return v;
}
