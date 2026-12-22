import { describe, expect, it } from 'vitest';
import { gereksizBildirimler, hatirlatmaId, hatirlatmaImzasi, hatirlatmaPlani, planFarki, PLAN_GUNU } from './hatirlatma';
import type { DersKaydi, Ogrenci, ProgramSatiri, Veri } from './types';
import { bosVeri } from '../store/depo';
import { ornekVeri } from '../store/ornekVeri';

const ogrenci = (p: Partial<Ogrenci> = {}): Ogrenci => ({
  id: 'a', ad: 'Elif Kaya', sinif: '11', renk: '#000', ucret: { tip: 'saatlik', tutar: 1000 }, baslangic: '2026-12-01', olusturma: '', ...p,
});
/** Salı 17:00, 1 saat */
const satir = (p: Partial<ProgramSatiri> = {}): ProgramSatiri => ({
  id: 's1', ogrenciId: 'a', gun: 2, saat: '17:00', sureDk: 60, tur: 'ders', baslangic: '2026-12-01', ...p,
});
const kayit = (p: Partial<DersKaydi> = {}): DersKaydi => ({
  id: 's1@2026-12-22', ogrenciId: 'a', programId: 's1', tarih: '2026-12-22', saat: '17:00', sureDk: 60, tur: 'ders', durum: 'planli', ...p,
});
const veri = (p: Partial<Veri> = {}): Veri => ({ ...bosVeri(), ogrenciler: [ogrenci()], program: [satir()], ...p });
const ayarla = (v: Veri, h: Partial<NonNullable<Veri['ayarlar']['hatirlatma']>>): Veri => ({
  ...v, ayarlar: { ...v.ayarlar, hatirlatma: { acik: true, dakika: 30, dersSonu: true, ...h } },
});
/** 22 Aralık 2026 Salı */
const sali = (saat: string) => new Date(`2026-12-22T${saat}:00`);
const p2 = (n: number) => String(n).padStart(2, '0');
const yaz = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
/** Yalnızca verilen günün planı: ['once 16:30', 'sonra 18:00'] */
const gun = (v: Veri, simdi: Date, tarih = '2026-12-22') =>
  hatirlatmaPlani(v, simdi).filter((h) => yaz(h.zaman).startsWith(tarih)).map((h) => `${h.tur} ${yaz(h.zaman).slice(11)}`);

describe('hatırlatma planı', () => {
  it('varsayılan: dersten 30 dakika önce ve ders bitince', () => {
    expect(gun(veri(), sali('09:00'))).toEqual(['once 16:30', 'sonra 18:00']);
  });

  it('seçilen süreye uyar, ders sonu sorusu ve hepsi kapatılabilir', () => {
    expect(gun(ayarla(veri(), { dakika: 60 }), sali('09:00'))).toEqual(['once 16:00', 'sonra 18:00']);
    expect(gun(ayarla(veri(), { dersSonu: false }), sali('09:00'))).toEqual(['once 16:30']);
    expect(hatirlatmaPlani(ayarla(veri(), { acik: false }), sali('09:00'))).toEqual([]);
  });

  it('zamanı geçmiş hatırlatma kurulmaz', () => {
    expect(gun(veri(), sali('16:30'))).toEqual(['sonra 18:00']);
    expect(gun(veri(), sali('18:00'))).toEqual([]);
  });

  it('gelecek haftalar da planlanır ve her açılışta ileri kayar', () => {
    const plan = hatirlatmaPlani(veri(), sali('09:00'));
    expect(new Set(plan.map((h) => h.tarih)).size).toBe(PLAN_GUNU / 7 + 1);
    expect(plan.at(-1)!.tarih).toBe('2027-01-26');
  });

  it.each(['yapildi', 'ogrenci_iptal', 'ogretmen_iptal'] as const)('%s olan derse hatırlatma yok, sonraki hafta sürer', (durum) => {
    const v = veri({ dersler: [kayit({ durum })] });
    expect(gun(v, sali('09:00'))).toEqual([]);
    expect(gun(v, sali('09:00'), '2026-12-29')).toEqual(['once 16:30', 'sonra 18:00']);
  });

  it('ertelenen ders yeni gününde ve saatinde hatırlatılır', () => {
    const v = veri({
      dersler: [
        kayit({ durum: 'ertelendi', telafiDersId: 'd9' }),
        kayit({ id: 'd9', programId: undefined, tarih: '2026-12-24', saat: '19:30', ekDers: true, yerineGectigiDersId: 's1@2026-12-22' }),
      ],
    });
    expect(gun(v, sali('09:00'))).toEqual([]);
    expect(gun(v, sali('09:00'), '2026-12-24')).toEqual(['once 19:00', 'sonra 20:30']);
  });

  it('tatil günündeki ders hatırlatılmaz', () => {
    const v = veri({ tatiller: [{ id: 't', ad: 'Tatil', bas: '2026-12-21', bit: '2026-12-25' }] });
    expect(gun(v, sali('09:00'))).toEqual([]);
    expect(gun(v, sali('09:00'), '2026-12-29')).toHaveLength(2);
  });

  it('ayrılan öğrencinin sonraki dersleri hatırlatılmaz', () => {
    const v = veri({ ogrenciler: [ogrenci({ ayrilisTarihi: '2026-12-22' })] });
    expect(new Set(hatirlatmaPlani(v, sali('09:00')).map((h) => h.tarih))).toEqual(new Set(['2026-12-22']));
  });

  it('örnek öğrenciler için bildirim gelmez', () => {
    expect(hatirlatmaPlani(ornekVeri('2026-12-22'), sali('00:01'))).toEqual([]);
  });

  it('gece yarısını geçen dersin sorusu ertesi gün gelir', () => {
    const v = veri({ program: [satir({ gun: 1, saat: '23:30' })] });
    expect(gun(v, sali('00:10'))).toEqual(['sonra 00:30']);
    expect(gun(veri({ program: [satir({ saat: '00:15' })] }), sali('00:00'), '2026-12-28')).toEqual(['once 23:45']);
  });

  it('en yakın hatırlatmalar tutulur, telefonun alarm sınırı aşılmaz', () => {
    const program = Array.from({ length: 50 }, (_, i) => satir({ id: `s${i}`, gun: ((i % 7) + 1) as 1 }));
    const plan = hatirlatmaPlani(veri({ program }), sali('09:00'));
    expect(plan).toHaveLength(300);
    expect(plan.every((h, i) => !i || plan[i - 1].zaman <= h.zaman)).toBe(true);
    expect(new Set(plan.map((h) => h.id)).size).toBe(300);
  });

  it('yazılar geç gelse de doğru kalır', () => {
    const [once, sonra] = hatirlatmaPlani(veri(), sali('09:00'));
    expect(once).toMatchObject({ baslik: "17:00'de ders: Elif Kaya", metin: 'Salı, 17:00–18:00' });
    expect(sonra.baslik).toBe('Ders yapıldı mı? Elif Kaya');
    expect(sonra.metin).toContain('sayılır');
    const kocluk = hatirlatmaPlani(veri({ program: [satir({ tur: 'kocluk' })], ayarlar: { ...bosVeri().ayarlar, otomatikYapildi: false } }), sali('09:00'));
    expect(kocluk[0].baslik).toBe("17:00'de koçluk: Elif Kaya");
    expect(kocluk[1]).toMatchObject({ baslik: 'Görüşme yapıldı mı? Elif Kaya', metin: 'Salı, 17:00–18:00' });
  });

  it('numara sabittir ve Android sınırı içindedir', () => {
    const id = hatirlatmaId('once', 's1@2026-12-22');
    expect(id).toBe(hatirlatmaId('once', 's1@2026-12-22'));
    expect(id).not.toBe(hatirlatmaId('sonra', 's1@2026-12-22'));
    expect(Number.isInteger(id) && id >= 0 && id <= 0x7fffffff).toBe(true);
  });
});

describe('plan farkı', () => {
  const kur = (v: Veri) => new Map(hatirlatmaPlani(v, sali('09:00')).map((h) => [h.id, hatirlatmaImzasi(h)]));

  it('değişiklik yoksa bir şey yapılmaz', () => {
    expect(planFarki(kur(veri()), hatirlatmaPlani(veri(), sali('09:00')))).toEqual({ iptal: [], kur: [] });
  });

  it('iptal edilen dersin iki hatırlatması kalkar, diğerlerine dokunulmaz', () => {
    const f = planFarki(kur(veri()), hatirlatmaPlani(veri({ dersler: [kayit({ durum: 'ogretmen_iptal' })] }), sali('09:00')));
    expect(new Set(f.iptal)).toEqual(new Set([hatirlatmaId('once', 's1@2026-12-22'), hatirlatmaId('sonra', 's1@2026-12-22')]));
    expect(f.kur).toEqual([]);
  });

  it('saat değişince aynı numara yeni saate kurulur', () => {
    const f = planFarki(kur(veri()), hatirlatmaPlani(veri({ dersler: [kayit({ saat: '18:00' })] }), sali('09:00')));
    expect(f.iptal).toEqual([]);
    expect(f.kur.map((h) => yaz(h.zaman))).toEqual(['2026-12-22 17:30', '2026-12-22 19:00']);
  });
});

describe('gereksiz bildirimler', () => {
  const once = hatirlatmaId('once', 's1@2026-12-22');
  const sonra = hatirlatmaId('sonra', 's1@2026-12-22');

  it('ders işaretlenince soru, ders bitince "ders var" haberi kalkar', () => {
    expect(gereksizBildirimler(veri(), sali('17:30'))).not.toContain(once);
    expect(gereksizBildirimler(veri(), sali('18:05'))).toContain(once);
    expect(gereksizBildirimler(veri(), sali('18:05'))).not.toContain(sonra);
    expect(gereksizBildirimler(veri({ dersler: [kayit({ durum: 'yapildi' })] }), sali('18:05'))).toContain(sonra);
  });

  it('ertesi gün kendiliğinden "yapıldı" sayılan dersin sorusu durur (iptal edildiyse düzeltilebilsin)', () => {
    expect(gereksizBildirimler(veri(), new Date('2026-12-23T09:00:00'))).not.toContain(sonra);
  });
});
