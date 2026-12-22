import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

// Ders hafızası, listeden konu seçme, denemede yanlış konular ve gelişim raporu.
// Saat sabittir: 22 Aralık 2026 Salı 16:00 (örneklerde o gün Elif 17:00 ve Ayşe 19:00 dersi var).

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T16:00:00+03:00'));
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/bugun');
  await page.getByRole('button', { name: 'Önce örneklerle denemek istiyorum' }).click();
  await expect(page.getByRole('heading', { name: 'Bugün', level: 1 })).toBeVisible();
});

const kart = (page: Page, ad: string) => page.locator('li.ders', { hasText: ad });
const pencere = (page: Page) => page.locator('dialog[open]');

test('geçen dersin konusu ve ödevi Bugün sayfasında görünür, ödev işaretlenir', async ({ page }) => {
  const ayse = kart(page, 'Ayşe Çelik');
  await expect(ayse).toContainText('Geçen ders: 15 Aralık Salı');
  await expect(ayse).toContainText('Köklü İfadeler');
  await expect(ayse).toContainText('Test 7 ve 8');
  await ayse.getByRole('radio', { name: 'Yarım' }).click();
  await expect(ayse).toContainText('Ödev: yarım');
  await expect(ayse.getByRole('radio')).toHaveCount(0);

  // Derse dokununca değiştirilebilir
  await ayse.getByRole('button', { name: 'Ayşe Çelik', exact: true }).click();
  await pencere(page).getByRole('radio', { name: 'Evet' }).click();
  await expect(pencere(page).getByRole('radio', { name: 'Evet' })).toHaveAttribute('aria-checked', 'true');
  await page.goBack();
  await expect(ayse).toContainText('Ödev: yapmış');
});

test('konu listeden seçilir, konu takibine geçer', async ({ page }) => {
  await kart(page, 'Ayşe Çelik').getByRole('button', { name: 'Ayşe Çelik', exact: true }).click();
  const p = pencere(page);
  await p.getByRole('button', { name: 'Konu ve ödev yaz' }).click();
  await p.getByLabel('Verilen ödev').fill('Test 9');
  await p.getByRole('button', { name: 'Listeden konu seç' }).click();
  await p.getByRole('checkbox', { name: 'Üslü İfadeler' }).click();
  // Telefonun geri tuşu forma döner; seçim ve yazılanlar durur
  await page.goBack();
  await expect(p.getByLabel('Verilen ödev')).toHaveValue('Test 9');
  await p.getByRole('button', { name: 'Konuları değiştir' }).click();
  await p.getByRole('checkbox', { name: 'Sayı Kümeleri', exact: true }).click();
  await p.getByRole('button', { name: 'Tamam (2 konu seçili)' }).click();
  await p.getByRole('radiogroup', { name: 'Üslü İfadeler' }).getByRole('radio', { name: 'Bitti' }).click();
  await p.getByRole('button', { name: 'Kaydet' }).click();
  await expect(p).toContainText('Üslü İfadeler, Sayı Kümeleri');
  await page.goBack();
  await expect(p).toHaveCount(0);

  await page.evaluate(() => (location.hash = '#/ogrenci/ornek-ayse/konular'));
  await expect(page.getByRole('button', { name: /^Üslü İfadeler/ })).toContainText('Bitti');
  await expect(page.getByRole('button', { name: /^Sayı Kümeleri/ })).toContainText('Çalışıyoruz');
});

test('denemede yanlış konu seçilir, listede çıkar ve göreve eklenir', async ({ page }) => {
  await page.evaluate(() => (location.hash = '#/kocluk/ornek-elif/denemeler'));
  const hareket = page.locator('li', { hasText: 'Hareket Problemleri' });
  await expect(hareket).toContainText('3 denemede yanlış');

  await page.getByRole('button', { name: 'TYT deneme sonucu ekle' }).click();
  await page.getByRole('button', { name: 'Yanlış yapılan konuları seç' }).click();
  await pencere(page).getByRole('checkbox', { name: 'Hareket Problemleri' }).click();
  await pencere(page).getByRole('button', { name: 'Tamam (1 konu seçili)' }).click();
  await expect(page.locator('.konu-listesi')).toContainText('Hareket Problemleri');
  await page.getByRole('button', { name: 'Kaydet' }).click();

  await expect(hareket).toContainText('4 denemede yanlış');
  await page.getByRole('button', { name: 'Hareket Problemleri: Haftalık görevlere ekle' }).click();
  await expect(hareket).toContainText('Bu haftanın görevlerinde');
  await page.getByRole('button', { name: 'Haftalık görevler', exact: true }).click();
  await expect(page.getByText('Hareket Problemleri: konu tekrarı ve soru çözümü')).toBeVisible();
});

test('gelişim raporu PDF olarak hazırlanır; ücret yalnızca istenirse eklenir', async ({ page }) => {
  // Paylaş menüsü yerine dosya insin
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }));
  await page.evaluate(() => (location.hash = '#/ogrenci/ornek-elif/gelisim'));
  await expect(page.getByText('Türev: zincir kuralı')).toBeVisible();
  await page.getByLabel('Öğretmen notu').fill('Bu ay çok düzenli çalıştı; şimdi ığüşöç ĞÜŞİÖÇ.');

  await expect(page.getByText(/alınan ödeme/)).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Rapora ödeme ve borcu da ekle' }).click();
  await expect(page.getByText(/Aralık ayında alınan ödeme/)).toBeVisible();
  await page.getByRole('checkbox', { name: 'Rapora ödeme ve borcu da ekle' }).click();

  const indirme = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Raporu PDF olarak gönder' }).click();
  const dosya = await indirme;
  expect(dosya.suggestedFilename()).toBe('Elif Kaya Aralık 2026 gelişim raporu.pdf');
  const icerik = readFileSync(await dosya.path());
  expect(icerik.subarray(0, 8).toString('latin1')).toBe('%PDF-1.4');
  expect(icerik.length).toBeGreaterThan(50_000);

  // Not kaydedilmiştir: çıkıp dönünce durur
  await page.evaluate(() => (location.hash = '#/bugun'));
  await page.evaluate(() => (location.hash = '#/ogrenci/ornek-elif/gelisim'));
  await expect(page.getByLabel('Öğretmen notu')).toHaveValue(/çok düzenli/);
});

test('ay ve hafta gezgininde Önceki, tarih ve Sonraki yan yana durur', async ({ page }) => {
  for (const yol of ['/rapor', '/ogrenci/ornek-elif/gelisim', '/kocluk/ornek-elif/hedefler']) {
    await page.evaluate((y) => (location.hash = `#${y}`), yol);
    const gezgin = page.locator('.hafta-gezgini');
    const once = await gezgin.getByRole('button', { name: 'Önceki' }).boundingBox();
    const sonra = await gezgin.getByRole('button', { name: 'Sonraki' }).boundingBox();
    expect(Math.abs(once!.y - sonra!.y), yol).toBeLessThan(2);
  }
});
