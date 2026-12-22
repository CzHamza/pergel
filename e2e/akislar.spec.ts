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
  await expect(page.getByRole('heading', { name: 'Pergel' })).toBeVisible();
  await page.getByLabel('Adınız').fill('Hatice Öğretmen');
  await page.getByRole('button', { name: 'Başlayalım: ilk öğrencimi ekle' }).click();

  // 1. adım
  await page.getByLabel('Öğrencinin adı soyadı').fill('Deneme Öğrenci');
  await page.getByRole('radio', { name: '11' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  // 2. adım: iletişim
  await page.getByLabel('Velinin telefonu').fill('0532 111 22 33');
  await page.getByRole('button', { name: 'İleri' }).click();
  // 3. adım: koçluk
  await page.getByRole('radio', { name: 'Hayır' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  // 4. adım: iki gün ve saat seçip "ekle"ye basmadan İleri
  await page.getByRole('checkbox', { name: 'Salı' }).click();
  await page.getByRole('checkbox', { name: 'Perşembe' }).click();
  await page.getByRole('radio', { name: '17:00' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  // 5. adım: ücret
  await page.getByRole('radio', { name: /Saatlik/ }).click();
  await page.getByLabel('1 saatlik ders ücreti').fill('1000');
  await page.getByRole('button', { name: 'İleri' }).click();
  // 6. adım: kontrol
  await expect(page.getByText(/Salı 17:00.*Perşembe 17:00/)).toBeVisible();
  await page.getByRole('button', { name: 'Öğrenciyi kaydet' }).click();

  await expect(page.getByRole('heading', { name: 'Deneme Öğrenci', level: 1 })).toBeVisible();
  await expect(page.getByText('Salı 17:00', { exact: true })).toBeVisible();
  await expect(page.getByText('Perşembe 17:00', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Veliye yaz/ }).or(page.getByRole('button', { name: /Veliye yaz/ }))).toBeVisible();

  // Sayfa yenilense de bilgiler durur
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Deneme Öğrenci', level: 1 })).toBeVisible();
});

test('var olan öğrenciye tek seferde iki gün eklenir, geri alınca ikisi de kalkar', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/ogrenci/ornek-burak');
  const saatler = page.getByRole('region', { name: 'Ders saatleri' }).getByRole('listitem');
  await expect(saatler.first()).toBeVisible();
  const once = await saatler.count();
  await page.getByRole('button', { name: 'Haftalık ders saati ekle' }).click();
  const pencere = page.locator('dialog[open]');
  for (const gun of ['Cuma', 'Pazartesi', 'Pazar']) await pencere.getByRole('checkbox', { name: gun, exact: true }).click();
  // Yeniden dokununca seçim kalkar
  await pencere.getByRole('checkbox', { name: 'Pazar', exact: true }).click();
  await pencere.getByRole('radio', { name: '08:00' }).click();
  await pencere.getByRole('button', { name: '2 ders saatini ekle' }).click();
  await expect(saatler).toHaveCount(once + 2);
  await expect(page.getByText('Pazartesi 08:00', { exact: true })).toBeVisible();
  await expect(page.getByText('Cuma 08:00', { exact: true })).toBeVisible();
  await page.locator('.bildirim').getByRole('button', { name: 'Geri al' }).click();
  await expect(saatler).toHaveCount(once);
});

test('telefonun geri tuşu açık pencereyi kapatır, sayfadan çıkmaz', async ({ page }) => {
  await ornekleriYukle(page);
  await page.getByRole('button', { name: /İptal \/ ertele/ }).first().click();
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
  await page.getByRole('button', { name: /İptal \/ ertele/ }).first().click();
  await page.getByRole('button', { name: 'Öğrenci gelemedi / iptal etti' }).click();
  // İkinci adım: yalnızca o sebeple ilgili soru gelir
  await expect(page.getByText('Telafi dersi yapacak mısınız?')).toBeVisible();
  await page.getByRole('button', { name: 'Evet, telafi yapacağız' }).click();
  await expect(page.getByText(/Telafisi bekleyen 2 ders var/)).toBeVisible();
  await page.getByText(/Telafisi bekleyen 2 ders var/).click();
  await expect(page.getByRole('heading', { name: 'Telafi bekleyenler' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gün belirle' })).toHaveCount(2);
});

const git = (page: Page, yol: string) => page.evaluate((y) => void (location.hash = `#${y}`), yol);

test('programdan yalnızca o günün dersi iptal edilir, sonra geri getirilir', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/hafta');
  // Gelecek haftaya bakılır ki testin çalıştığı gün sonucu etkilemesin
  await page.getByRole('button', { name: 'Sonraki hafta' }).click();
  await expect(page.getByText(/Gelecek hafta:/)).toBeVisible();
  const persembe = page.getByRole('region', { name: 'Perşembe' });
  const mehmet = persembe.getByRole('button', { name: /Mehmet Demir/ });
  await mehmet.click();
  const pencere = page.locator('dialog[open]');
  await expect(pencere.getByRole('button', { name: 'Ders yapıldı' })).toHaveCount(0);
  await pencere.getByRole('button', { name: 'Dersi iptal et / ertele' }).click();
  await pencere.getByRole('button', { name: 'Ben iptal ettim' }).click();
  await pencere.getByRole('button', { name: 'Hayır, telafi yok' }).click();
  await expect(pencere.getByRole('heading', { name: 'Ders iptal edildi' })).toBeVisible();
  await expect(pencere.getByRole('button', { name: 'Veliye iptali haber ver' })).toBeVisible();
  await pencere.getByRole('button', { name: 'Tamam' }).click();
  await expect(mehmet).toContainText('İptal ettim');
  await expect(persembe.getByRole('button', { name: /Ece Koç/ })).not.toContainText('İptal');

  // Sonraki hafta etkilenmez
  await page.getByRole('button', { name: 'Sonraki hafta' }).click();
  await expect(page.getByText(/Gelecek hafta:/)).toHaveCount(0);
  await expect(mehmet).not.toContainText('İptal');
  await page.getByRole('button', { name: 'Önceki hafta' }).click();
  await mehmet.click();
  await pencere.getByRole('button', { name: 'İptali kaldır, ders yapılacak' }).click();
  await expect(pencere.getByRole('button', { name: 'Dersi iptal et / ertele' })).toBeVisible();
});

test('öğrenciyle çalışma bitince dersleri programdan kalkar, kaydı ayrılanlarda durur', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/ogrenci/ornek-burak');
  await page.getByRole('button', { name: 'Bu öğrenciyle çalışmayı bitir' }).click();
  await page.getByRole('button', { name: 'Evet, bitir' }).click();
  // Pazartesi çalıştırılırsa o günkü ders de sorulur
  const bugunku = page.getByRole('button', { name: 'Hayır, bugünkü ders de iptal' });
  const ayrildi = page.getByText(/tarihinde ayrıldı/);
  await expect(bugunku.or(ayrildi)).toBeVisible();
  if (await bugunku.isVisible()) await bugunku.click();
  await expect(ayrildi).toBeVisible();
  await git(page, '/hafta');
  await page.getByRole('button', { name: 'Sonraki hafta' }).click();
  await expect(page.getByRole('button', { name: /Zeynep Arslan/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Burak Şahin/ })).toHaveCount(0);
  await git(page, '/ogrenciler');
  await page.getByRole('button', { name: 'Ayrılan öğrenciler (1)' }).click();
  await expect(page.getByRole('button', { name: /Burak Şahin/ })).toBeVisible();
});

test('yeni öğrenci eklerken geri tuşu yazılanları silmez', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/ogrenciler');
  await page.getByRole('button', { name: /[Öö]ğrenci ekle/ }).first().click();
  await page.getByLabel('Öğrencinin adı soyadı').fill('Deneme Öğrenci');
  await page.getByRole('radio', { name: '11' }).click();
  await page.getByRole('button', { name: 'İleri' }).click();
  await expect(page.getByLabel('Velinin telefonu')).toBeVisible();

  // İkinci adımdan birinciye döner, ad yerinde durur
  await page.goBack();
  await expect(page.getByLabel('Öğrencinin adı soyadı')).toHaveValue('Deneme Öğrenci');
  // İlk adımda sorar; kalınca yazılanlar durur
  await page.goBack();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByLabel('Öğrencinin adı soyadı')).toHaveValue('Deneme Öğrenci');
  // Çıkmak isteyince gerçekten çıkar
  await page.goBack();
  await page.getByRole('button', { name: 'Kaydetmeden çık' }).click();
  await expect(page.getByRole('heading', { name: 'Öğrenciler', level: 1 })).toBeVisible();
});

test('pencereler kapandıktan sonra geri tuşu boşa gitmez', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/ogrenciler');
  await expect(page.getByRole('heading', { name: 'Öğrenciler', level: 1 })).toBeVisible();
  await git(page, '/ogrenci/ornek-burak/hesap');
  await page.getByRole('button', { name: /ödemeyi düzelt/ }).first().click();
  await page.getByRole('button', { name: 'Bu ödemeyi sil' }).click();
  await expect(page.locator('dialog[open]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Evet, sil' }).click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('.bildirim')).toContainText('Ödeme silindi');
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Öğrenciler', level: 1 })).toBeVisible();
});

test('yanlış yazılan ödeme düzeltilebilir', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/ogrenci/ornek-burak/hesap');
  await page.getByRole('button', { name: /ödemeyi düzelt/ }).first().click();
  await page.getByLabel('Ne kadar ödedi?').fill('1.234');
  await page.locator('dialog[open]').getByRole('button', { name: 'Kaydet' }).click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('cell', { name: '1.234 TL', exact: true })).toBeVisible();
});

test('bütün bilgileri silmekten vazgeçilince hiçbir şey silinmez', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/ayarlar');
  await page.getByRole('button', { name: /[Bb]ütün bilgileri sil/ }).click();
  await expect(page.getByRole('heading', { name: 'Bütün bilgiler silinsin mi?' })).toBeVisible();
  await page.goBack();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Emin misiniz?' })).toHaveCount(0);
  await git(page, '/ogrenciler');
  await expect(page.getByText('Burak Şahin')).toBeVisible();
});

test('AYT denemesi kaydedilince AYT bölümüne dönülür', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/kocluk/ornek-elif/denemeler/AYT');
  await git(page, '/kocluk/ornek-elif/deneme-ekle/AYT');
  await page.getByLabel('Denemenin adı').fill('Deneme AYT 9');
  await page.getByRole('button', { name: /[Kk]aydet/ }).click();
  await expect(page.getByRole('button', { name: /^Deneme AYT 9/ })).toBeVisible();
  await expect(page).toHaveURL(/denemeler\/AYT$/);
});

test('yarım kalan deneme sorulmadan kaybolmaz', async ({ page }) => {
  await ornekleriYukle(page);
  await git(page, '/kocluk/ornek-elif/denemeler/TYT');
  await git(page, '/kocluk/ornek-elif/deneme-ekle/TYT');
  await page.getByLabel('Denemenin adı').fill('Yarım');
  await page.goBack();
  await page.getByRole('button', { name: 'Sayfada kal' }).click();
  await expect(page.getByLabel('Denemenin adı')).toHaveValue('Yarım');
});
