import type { Veri } from '../domain/types';
import { gereksizBildirimler, hatirlatmaImzasi, hatirlatmaPlani, planFarki, type Hatirlatma } from '../domain/hatirlatma';

/** Telefonun bildirim hizmeti (gerçeği lib/android.ts içinde, testlerde sahtesi) */
export interface BildirimHizmeti {
  /** Bildirim izni var mı? İzin penceresi açmaz. */
  izinVar(): Promise<boolean>;
  /** Tam zamanında alarm kurma izni var mı? */
  kesinMi(): Promise<boolean>;
  /** Telefonda kayıtlı hatırlatmalar; gösterilmiş olanlar da listede kalabilir */
  kayitlilar(): Promise<number[]>;
  kur(plan: Hatirlatma[], kesin: boolean): Promise<void>;
  iptal(idler: number[]): Promise<void>;
  /** Bildirim çubuğundan kaldırır; henüz gösterilmemiş hatırlatmaya dokunmaz */
  kaldir(idler: number[]): Promise<void>;
  /** Şu an bildirim çubuğunda duranlar */
  gorunenler(): Promise<number[]>;
}

/**
 * Telefondaki hatırlatmaları güncel veriye uydurur. Aynı anda tek eşitleme çalışır; o sırada gelen
 * istek kaybolmaz, bitince bir kere daha çalışır.
 */
export function hatirlaticiYap(hizmet: BildirimHizmeti, veriAl: () => Veri, simdi: () => Date = () => new Date()) {
  /** Bu açılışta kurulanlar. null: bilinmiyor, hepsi yeniden kurulur (uygulama yeni açıldı ya da hata oldu) */
  let kurulu: Map<number, string> | null = null;
  let kuruluKesin = false;
  let calisan: Promise<void> | null = null;
  let tekrar = false;

  async function birKere() {
    const veri = veriAl();
    const [izin, kesin] = [await hizmet.izinVar(), await hizmet.kesinMi()];
    const plan = izin ? hatirlatmaPlani(veri, simdi()) : [];
    // Telefonun kaydına güvenilmez: alarmlar silinmiş ama kaydı kalmış olabilir (ör. yeni telefona taşıma).
    // Bu yüzden her açılışta ve kesin alarm izni değişince hepsi yeniden kurulur.
    const bastan = !kurulu || kesin !== kuruluKesin;
    const kayitlilar = kurulu ? [] : await hizmet.kayitlilar();
    const onceki: Map<number, string> = bastan ? new Map([...(kurulu?.keys() ?? []), ...kayitlilar].map((id) => [id, ''])) : kurulu!;
    const fark = planFarki(onceki, plan);
    kurulu = null;
    if (fark.iptal.length) await hizmet.iptal(fark.iptal);
    // Gösterilmiş ve çubuktan kalkmış bildirimlerin kaydı telefonda birikmesin
    const gorunen = new Set(await hizmet.gorunenler());
    const gereksiz = gereksizBildirimler(veri, simdi()).filter((id) => gorunen.has(id));
    const kalkmis = fark.iptal.filter((id) => !gorunen.has(id));
    if (gereksiz.length || kalkmis.length) await hizmet.kaldir([...new Set([...gereksiz, ...kalkmis])]);
    if (fark.kur.length) await hizmet.kur(fark.kur, kesin);
    kurulu = new Map(plan.map((h) => [h.id, hatirlatmaImzasi(h)]));
    kuruluKesin = kesin;
  }

  /** Telefondaki hatırlatmaları günceller; hata olursa bir sonraki çağrıda baştan kurar */
  function esitle(): Promise<void> {
    if (calisan) {
      tekrar = true;
      return calisan;
    }
    calisan = (async () => {
      try {
        do {
          tekrar = false;
          await birKere();
        } while (tekrar);
      } finally {
        calisan = null;
      }
    })();
    return calisan;
  }

  return { esitle };
}
