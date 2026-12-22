import { beforeEach, describe, expect, it } from 'vitest';
import { hatirlaticiYap, type BildirimHizmeti } from './hatirlatici';
import { hatirlatmaId, type Hatirlatma } from '../domain/hatirlatma';
import { bosVeri } from '../store/depo';
import type { DersDurumu, Veri } from '../domain/types';

/** Android gibi davranan sahte bildirim hizmeti */
class Sahte implements BildirimHizmeti {
  izin = true;
  kesin = true;
  alarmlar = new Map<number, { h: Hatirlatma; kesin: boolean }>();
  kayit = new Set<number>();
  gorunen = new Set<number>();
  kurulan = 0;
  bozuk = false;
  izinVar = async () => this.izin;
  kesinMi = async () => this.kesin;
  kayitlilar = async () => [...this.kayit];
  gorunenler = async () => [...this.gorunen];
  kur = async (plan: Hatirlatma[], kesin: boolean) => {
    if (this.bozuk) throw new Error('kurulamadı');
    for (const h of plan) {
      this.alarmlar.set(h.id, { h, kesin });
      this.kayit.add(h.id);
      this.kurulan++;
    }
  };
  iptal = async (idler: number[]) => {
    for (const id of idler) if (this.alarmlar.delete(id)) this.kayit.delete(id);
  };
  kaldir = async (idler: number[]) => {
    for (const id of idler) {
      this.gorunen.delete(id);
      if (!this.alarmlar.has(id)) this.kayit.delete(id);
    }
  };
}

const temel = (): Veri => ({
  ...bosVeri(),
  ogrenciler: [{ id: 'a', ad: 'Elif Kaya', sinif: '11', renk: '#000', ucret: { tip: 'saatlik', tutar: 1000 }, baslangic: '2026-12-01', olusturma: '' }],
  program: [{ id: 's1', ogrenciId: 'a', gun: 2, saat: '17:00', sureDk: 60, tur: 'ders', baslangic: '2026-12-01' }],
});
const isaretle = (v: Veri, durum: DersDurumu): Veri => ({
  ...v,
  dersler: [{ id: 's1@2026-12-22', ogrenciId: 'a', programId: 's1', tarih: '2026-12-22', saat: '17:00', sureDk: 60, tur: 'ders', durum }],
});
const once = hatirlatmaId('once', 's1@2026-12-22');
const sonra = hatirlatmaId('sonra', 's1@2026-12-22');

let s: Sahte;
let v: Veri;
let saat: string;
const yap = () => hatirlaticiYap(s, () => v, () => new Date(`2026-12-22T${saat}:00`));

beforeEach(() => {
  s = new Sahte();
  v = temel();
  saat = '09:00';
});

describe('hatırlatmaları telefona uydurma', () => {
  it('ilk açılışta hepsi kurulur, sonra yalnızca değişenler', async () => {
    const h = yap();
    await h.esitle();
    expect(s.alarmlar.size).toBe(12);
    await h.esitle();
    expect(s.kurulan).toBe(12);
    v = isaretle(v, 'ogretmen_iptal');
    await h.esitle();
    expect(s.alarmlar.size).toBe(10);
    expect(s.kurulan).toBe(12);
  });

  it('kaydı duran ama alarmı silinmiş hatırlatmalar yeni açılışta yeniden kurulur', async () => {
    await yap().esitle();
    s.alarmlar.clear();
    await yap().esitle();
    expect(s.alarmlar.size).toBe(12);
  });

  it('önceki açılıştan kalan, artık olmayan dersin alarmı silinir', async () => {
    await yap().esitle();
    v = { ...v, program: [], ogrenciler: [] };
    await yap().esitle();
    expect(s.alarmlar.size).toBe(0);
    expect(s.kayit.size).toBe(0);
  });

  it('izin yoksa ya da ayar kapalıysa hiçbir şey kurulmaz, kurulu olanlar silinir', async () => {
    const h = yap();
    await h.esitle();
    v = { ...v, ayarlar: { ...v.ayarlar, hatirlatma: { acik: false, dakika: 30, dersSonu: true } } };
    await h.esitle();
    expect(s.alarmlar.size).toBe(0);
    s = new Sahte();
    s.izin = false;
    v = temel();
    await yap().esitle();
    expect(s.kurulan).toBe(0);
  });

  it('kesin alarm izni verilince hepsi yeniden, tam zamanlı kurulur', async () => {
    s.kesin = false;
    const h = yap();
    await h.esitle();
    expect([...s.alarmlar.values()].every((a) => !a.kesin)).toBe(true);
    s.kesin = true;
    await h.esitle();
    expect([...s.alarmlar.values()].every((a) => a.kesin)).toBe(true);
  });

  it('ders işaretlenince ekranda duran soru kalkar, işaretlenmemişse durur', async () => {
    saat = '18:05';
    s.kayit = new Set([once, sonra]);
    s.gorunen = new Set([once, sonra]);
    const h = yap();
    await h.esitle();
    expect([...s.gorunen]).toEqual([sonra]);
    v = isaretle(v, 'yapildi');
    await h.esitle();
    expect(s.gorunen.size).toBe(0);
  });

  it('eşitleme sürerken gelen değişiklik kaybolmaz', async () => {
    const h = yap();
    const ilk = h.esitle();
    v = isaretle(v, 'ogrenci_iptal');
    await Promise.all([ilk, h.esitle()]);
    expect(s.alarmlar.has(once)).toBe(false);
    expect(s.alarmlar.size).toBe(10);
  });

  it('hata olursa bir sonraki denemede baştan kurulur', async () => {
    const h = yap();
    s.bozuk = true;
    await expect(h.esitle()).rejects.toThrow();
    s.bozuk = false;
    await h.esitle();
    expect(s.alarmlar.size).toBe(12);
  });
});
