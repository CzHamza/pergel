import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

// Android uygulamasında görünen bölümler: ilk açılışta taşıma, hatırlatma kartı ve ayarları.
// Tarayıcıda çalışır; bildirimin telefona gelmesi ancak emülatörde ya da telefonda denenebilir.
// Saat sabittir: 22 Aralık 2026 Salı 16:00.

const ANDROID = 'http://localhost:5174';
test.use({ baseURL: ANDROID });

const YEDEK = {
  surum: 1,
  ayarlar: { ogretmenAdi: 'Deneme', yaziBoyutu: 'buyuk', otomatikYapildi: true, ilkKurulumTamam: true },
  ogrenciler: [{ id: 'a', ad: 'Deniz Örnek', sinif: '11', renk: '#2446A6', ucret: { tip: 'saatlik', tutar: 1000 }, baslangic: '2026-12-01', olusturma: '' }],
  program: [{ id: 's1', ogrenciId: 'a', gun: 2, saat: '18:00', sureDk: 60, tur: 'ders', baslangic: '2026-12-01' }],
  dersler: [], odemeler: [], denemeler: [], gorusmeler: [], hedefler: [], tatiller: [], konuDurumlari: {}, raporNotlari: {},
};

const pencere = (page: Page) => page.locator('dialog[open]');
const kart = (page: Page) => page.getByRole('region', { name: 'Ders hatırlatmaları' });
const kayitliAyar = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('pergel:veri') ?? '{}').ayarlar?.hatirlatma);

async function yedekSec(page: Page, icerik: string) {
  const secici = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Yedekten geri yükle' }).click();
  await (await secici).setFiles({ name: 'pergel-yedek-2026-12-22.txt', mimeType: 'text/plain', buffer: Buffer.from(icerik) });
}

async function yedekleBasla(page: Page) {
  await yedekSec(page, JSON.stringify(YEDEK));
  await expect(pencere(page)).toContainText('1 öğrenci');
  await pencere(page).getByRole('button', { name: 'Evet, geri yükle' }).click();
  await expect(page.getByRole('heading', { name: 'Bugün', level: 1 })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T16:00:00+03:00'));
  await page.goto('/');
});

test('ilk açılışta eski Pergel\'in yedeği yüklenir', async ({ page }) => {
  await expect(page.getByRole('heading', { name: "Pergel'i daha önce kullandınız mı?" })).toBeVisible();
  await yedekSec(page, 'bu bir yedek değil');
  await expect(page.getByRole('alert')).toContainText('Dosya okunamadı');
  await yedekleBasla(page);
  await expect(page.locator('li.ders', { hasText: 'Deniz Örnek' })).toBeVisible();
});

test('hatırlatma kartı: istemeyen kapatır, geri alabilir', async ({ page }) => {
  await yedekleBasla(page);
  await expect(kart(page)).toContainText('Her dersten 30 dakika önce');
  await kart(page).getByRole('button', { name: 'İstemiyorum' }).click();
  await expect(kart(page)).toHaveCount(0);
  expect(await kayitliAyar(page)).toMatchObject({ acik: false });
  await page.getByRole('button', { name: 'Geri al' }).click();
  await expect(kart(page)).toBeVisible();
});

test('izin verilmişse kart çıkmaz', async ({ page, context }) => {
  await context.grantPermissions(['notifications'], { origin: ANDROID });
  await page.reload();
  await yedekleBasla(page);
  await expect(page.locator('li.ders')).toBeVisible();
  await page.waitForTimeout(500);
  await expect(kart(page)).toHaveCount(0);
});

test('hatırlatma ayarları kaydedilir', async ({ page }) => {
  await yedekleBasla(page);
  await page.evaluate(() => (location.hash = '#/ayarlar'));
  const bolum = page.getByRole('region', { name: 'Ders hatırlatmaları' });
  await expect(bolum).toContainText('Bildirim izni kapalı');
  await bolum.getByRole('radio', { name: '1 saat' }).click();
  await bolum.getByRole('radio', { name: 'Sorulmasın' }).click();
  expect(await kayitliAyar(page)).toEqual({ acik: true, dakika: 60, dersSonu: false });
  await bolum.getByRole('button', { name: 'Hatırlatma gelmiyor mu?' }).click();
  await expect(bolum).toContainText('Kısıtlanmamış');
  await bolum.getByRole('radio', { name: 'Gelmesin' }).click();
  await expect(bolum.getByRole('radio', { name: '1 saat' })).toHaveCount(0);
  // Kapatıp açınca seçilen süre korunur
  await page.reload();
  await expect(bolum.getByRole('radio', { name: 'Gelmesin' })).toHaveAttribute('aria-checked', 'true');
  expect(await kayitliAyar(page)).toEqual({ acik: false, dakika: 60, dersSonu: false });
});

test('Android\'e özgü bölümler erişilebilir ve çok büyük yazıda taşmaz', async ({ page }) => {
  const hatalar: string[] = [];
  const denetle = async (ad: string) => {
    // Belirme animasyonu sürerken yazı soluk görünür, kontrast yanlış ölçülür
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))));
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    hatalar.push(...violations.map((v) => `${ad}: ${v.id} ${v.nodes[0].target.join(' ')}`));
    const [genislik, ekran] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (genislik > ekran) hatalar.push(`${ad}: yana taşıyor (${genislik} > ${ekran})`);
  };
  await denetle('ilk açılış');
  await yedekleBasla(page);
  await page.evaluate(() => (location.hash = '#/ayarlar'));
  await page.getByRole('radio', { name: 'Çok büyük' }).click();
  await page.getByRole('button', { name: 'Hatırlatma gelmiyor mu?' }).click();
  await denetle('ayarlar');
  await page.evaluate(() => (location.hash = '#/bugun'));
  await expect(kart(page)).toBeVisible();
  await denetle('bugün');
  expect(hatalar).toEqual([]);
});

test('internet sitesinde hatırlatma bölümü yoktur', async ({ page }) => {
  await page.goto('http://localhost:5173/');
  await expect(page.getByRole('heading', { name: 'Pergel', level: 1 })).toBeVisible();
  await expect(page.getByText("Pergel'i daha önce kullandınız mı?")).toHaveCount(0);
  await page.getByRole('button', { name: 'Önce örneklerle denemek istiyorum' }).click();
  await page.evaluate(() => (location.hash = '#/ayarlar'));
  await expect(page.getByRole('heading', { name: 'Yedekleme' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ders hatırlatmaları' })).toHaveCount(0);
});
