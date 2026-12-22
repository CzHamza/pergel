import { test, expect, type Page } from '@playwright/test';

// Kullanım kılavuzu için ekran görüntüleri üretir: docs/ekran/*.png
// Çalıştırma: EKRAN=1 npx playwright test e2e/ekran-goruntuleri.spec.ts

test.skip(!process.env.EKRAN, 'Yalnızca EKRAN=1 ile çalışır');
test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

async function cek(page: Page, ad: string, yol?: string) {
  if (yol) {
    await page.evaluate((y) => (location.hash = `#${y}`), yol);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  await page.waitForTimeout(150);
  // Hata ekranının görüntüsü kılavuza girmesin
  await expect(page.getByText('Bir sorun oluştu')).toHaveCount(0);
  await page.screenshot({ path: `docs/ekran/${ad}.png` });
}

test('ekran görüntüleri', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/bugun');
  await cek(page, '01-karsilama');

  await page.getByRole('button', { name: 'Önce örneklerle denemek istiyorum' }).click();
  await expect(page.getByRole('heading', { name: 'Bugün', level: 1 })).toBeVisible();
  // Bildirim görünmesin. Öğe silinmez: süresi dolunca React kaldıramaz ve uygulama hata ekranına düşer
  await page.addStyleTag({ content: '.bildirim { display: none !important; }' });
  await cek(page, '02-bugun');

  await page.getByRole('button', { name: /İptal \/ ertele/ }).first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await cek(page, '03-ders-yapilmadi');
  await page.goBack();

  await cek(page, '04-program', '/hafta');
  await cek(page, '05-ogrenciler', '/ogrenciler');
  await cek(page, '06-ogrenci', '/ogrenci/ornek-elif');
  await cek(page, '07-ogrenci-ekle', '/ogrenci-ekle');
  await cek(page, '08-odemeler', '/odemeler');
  await cek(page, '09-odeme-al', '/odeme-al/ornek-burak');
  await cek(page, '10-hesap-dokumu', '/ogrenci/ornek-burak/hesap');
  await cek(page, '11-kocluk', '/kocluk');
  await cek(page, '12-kocluk-ogrenci', '/kocluk/ornek-elif/denemeler');
  await page.evaluate(() => window.scrollTo(0, 380));
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'docs/ekran/13-net-grafigi.png' });
  await cek(page, '14-deneme-ekle', '/kocluk/ornek-elif/deneme-ekle/TYT');
  await cek(page, '15-hedefler', '/kocluk/ornek-elif/hedefler');
  await cek(page, '16-rapor', '/rapor');
  await cek(page, '17-ayarlar', '/ayarlar');
  await cek(page, '18-bos-saatler', '/bos-saatler');
  await cek(page, '19-tatiller', '/tatiller');
  await cek(page, '20-yardim', '/yardim');

  // Ders notu: listeden konu seçimi
  await page.evaluate(() => (location.hash = '#/ogrenci/ornek-elif'));
  await page.getByRole('button', { name: /Türev: zincir kuralı/ }).click();
  await page.getByRole('button', { name: 'Konu ve ödevi düzenle' }).click();
  await page.getByRole('button', { name: 'Konuları değiştir' }).click();
  await cek(page, '22-konu-sec');
  await page.goBack();
  await page.goBack();
  await cek(page, '23-gelisim-raporu', '/ogrenci/ornek-elif/gelisim');

  // Yeni öğrenci, 4. adım: haftada birden fazla gün seçimi
  await page.evaluate(() => (location.hash = '#/ogrenci-ekle'));
  await page.getByLabel('Öğrencinin adı soyadı').fill('Deniz Yıldız');
  await page.getByRole('radio', { name: '11' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  await page.getByRole('radio', { name: 'Hayır' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  await page.getByRole('checkbox', { name: 'Salı' }).click();
  await page.getByRole('checkbox', { name: 'Perşembe' }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await cek(page, '21-ders-gunleri');
});
