import { test, expect, type Page } from '@playwright/test';

// Annenin her gün yapacağı işlerin uçtan uca denemesi (telefon boyutunda).

async function temizBasla(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/bugun');
}

async function ornekleriYukle(page: Page) {
  await temizBasla(page);
  await page.getByRole('button', { name: 'Önce örneklerle denemek istiyorum' }).click();
  await expect(page.getByRole('heading', { name: 'Bugün', level: 1 })).toBeVisible();
}

test('ilk açılış: karşılama → ilk öğrenci → öğrenci sayfası', async ({ page }) => {
  await temizBasla(page);
  await expect(page.getByRole('heading', { name: 'Ders Defterim' })).toBeVisible();
  await page.getByLabel('Adınız').fill('Hatice Öğretmen');
  await page.getByRole('button', { name: 'Başlayalım: ilk öğrencimi ekle' }).click();

  // 1. adım
  await page.getByLabel('Öğrencinin adı soyadı').fill('Deneme Öğrenci');
  await page.getByRole('radio', { name: '11' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  // 2. adım: iletişim
  await page.getByLabel('Velinin telefonu').fill('0532 111 22 33');
  await page.getByRole('button', { name: 'İleri' }).click();
  // 3. adım: gün ve saat seçip "Bu saati ekle"ye basmadan İleri
  await page.getByRole('radio', { name: 'Salı' }).click();
  await page.getByRole('radio', { name: '17:00' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  // 4. adım: ücret
  await page.getByRole('radio', { name: /Saatlik/ }).click();
  await page.getByLabel('1 saatlik ders ücreti').fill('1000');
  await page.getByRole('button', { name: 'İleri' }).click();
  // 5. adım: koçluk
  await page.getByRole('radio', { name: 'Hayır' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  // 6. adım: kontrol
  await expect(page.getByText('Salı 17:00')).toBeVisible();
  await page.getByRole('button', { name: 'Öğrenciyi kaydet' }).click();

  await expect(page.getByRole('heading', { name: 'Deneme Öğrenci', level: 1 })).toBeVisible();
  await expect(page.getByText('Salı 17:00', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Veliye yaz/ }).or(page.getByRole('button', { name: /Veliye yaz/ }))).toBeVisible();

  // Sayfa yenilense de bilgiler durur
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Deneme Öğrenci', level: 1 })).toBeVisible();
});

test('telefonun geri tuşu açık pencereyi kapatır, sayfadan çıkmaz', async ({ page }) => {
  await ornekleriYukle(page);
  await page.getByRole('button', { name: /ders yapılmadı/ }).first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Bugün', level: 1 })).toBeVisible();
});

test('ders yapıldı işaretlenir ve geri alınabilir', async ({ page }) => {
  await ornekleriYukle(page);
  const yapildi = page.getByRole('button', { name: /ders yapıldı$/ }).first();
  const ad = (await yapildi.getAttribute('aria-label'))!.split(',')[0];
  await yapildi.click();
  await expect(page.locator('.bildirim')).toContainText(ad);
  await page.locator('.bildirim').getByRole('button', { name: 'Geri al' }).click();
  await expect(page.locator('.bildirim')).toContainText('Geri alındı');
});

test('ödeme alınca borç listesi güncellenir', async ({ page }) => {
  await ornekleriYukle(page);
  await page.getByRole('link', { name: 'Ödeme' }).click();
  await expect(page.getByText('2 öğrenci')).toBeVisible();
  await page.getByRole('button', { name: 'Ödeme aldım' }).first().click();
  await page.getByRole('button', { name: /Burak Şahin/ }).click();
  await expect(page.getByLabel('Ne kadar ödedi?')).not.toHaveValue('');
  await page.getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.getByText(/borcu kalmadı/)).toBeVisible();
  await page.getByRole('button', { name: 'Tamam' }).click();
  await expect(page.getByText('1 öğrenci')).toBeVisible();
});

test('iptal edilen ders telafi listesine düşer', async ({ page }) => {
  await ornekleriYukle(page);
  await page.getByRole('button', { name: /ders yapılmadı/ }).first().click();
  await page.getByRole('button', { name: 'Öğrenci gelemedi / iptal etti' }).click();
  // İkinci adım: yalnızca o sebeple ilgili soru gelir
  await expect(page.getByText('Telafi dersi yapacak mısınız?')).toBeVisible();
  await page.getByRole('button', { name: 'Evet, telafi yapacağız' }).click();
  await expect(page.getByText(/Telafisi bekleyen 2 ders var/)).toBeVisible();
  await page.getByText(/Telafisi bekleyen 2 ders var/).click();
  await expect(page.getByRole('heading', { name: 'Telafi bekleyenler' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gün belirle' })).toHaveCount(2);
});
