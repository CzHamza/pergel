import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Her ana sayfayı örnek verilerle açar ve axe ile WCAG 2.1 AA denetimi yapar.

const SAYFALAR = [
  '/bugun',
  '/hafta',
  '/ogrenciler',
  '/ogrenci/ornek-elif',
  '/ogrenci/ornek-elif/hesap',
  '/ogrenci/ornek-elif/konular',
  '/ogrenci/ornek-elif/gelisim',
  '/ogrenci/ornek-elif/duzenle',
  '/ogrenci-ekle',
  '/odemeler',
  '/odeme-al',
  '/odeme-al/ornek-burak',
  '/rapor',
  '/kocluk',
  '/kocluk/ornek-elif/denemeler',
  '/kocluk/ornek-elif/hedefler',
  '/kocluk/ornek-elif/konular',
  '/kocluk/ornek-elif/gorusmeler',
  '/kocluk/ornek-elif/deneme-ekle/TYT',
  '/ayarlar',
  '/ayarlar/takvim',
  '/telafi',
  '/tatiller',
  '/bos-saatler',
  '/yardim',
];

// Sayfalar bağımsız gruplara bölünür ki aynı anda denetlenebilsin; her sayfa yine denetlenir
const GRUPLAR = [0, 1, 2].map((g) => SAYFALAR.filter((_, i) => i % 3 === g));

async function ornekleriYukle(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/#/bugun');
  await page.getByRole('button', { name: 'Önce örneklerle denemek istiyorum' }).click();
  await expect(page.getByRole('heading', { name: 'Bugün', level: 1 })).toBeVisible();
}

async function denetle(page: Page, ad: string) {
  const sonuc = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const ozet = sonuc.violations.map((v) => `${ad}: [${v.impact}] ${v.id} (${v.nodes.length}) ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n    ')}`);
  return ozet;
}

for (const [g, sayfalar] of GRUPLAR.entries()) test(`ana sayfalar erişilebilirlik denetiminden geçer (${g + 1}/${GRUPLAR.length})`, async ({ page }) => {
  await ornekleriYukle(page);
  const hatalar: string[] = [];
  for (const yol of sayfalar) {
    await page.evaluate((y) => (location.hash = `#${y}`), yol);
    await page.waitForTimeout(250);
    await expect(page.locator('h1').first()).toBeVisible();
    hatalar.push(...(await denetle(page, yol)));
  }
  console.log(hatalar.join('\n') || 'Hiç sorun bulunmadı');
  expect(hatalar).toEqual([]);
});

test('ders penceresi açıkken erişilebilirlik', async ({ page }) => {
  await ornekleriYukle(page);
  await page.getByRole('button', { name: /İptal \/ ertele/ }).first().click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  const hatalar = await denetle(page, 'ders penceresi');
  console.log(hatalar.join('\n') || 'Hiç sorun bulunmadı');
  expect(hatalar).toEqual([]);
});

test('çok büyük yazıda sayfalar yana taşmaz', async ({ page }) => {
  await ornekleriYukle(page);
  await page.evaluate(() => (location.hash = '#/ayarlar'));
  await page.getByRole('radio', { name: 'Çok büyük' }).click();
  const tasanlar: string[] = [];
  for (const yol of SAYFALAR) {
    await page.evaluate((y) => (location.hash = `#${y}`), yol);
    await page.waitForTimeout(200);
    const tasma = await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      const sayfa = document.documentElement.scrollWidth - W;
      // Sabit konumlu öğeler (alt düğmeler, sekmeler) sayfa genişliğini etkilemez; onları ayrıca yakala
      const ogeler = [...document.querySelectorAll<HTMLElement>('button, a, h1, h2, input, .bildirim, .alt-eylemler *')]
        .filter((e) => {
          if (e.closest('.gizli')) return false; // yalnızca ekran okuyucu için olan görünmez öğeler
          const r = e.getBoundingClientRect();
          return r.width > 0 && (r.right > W + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 2);
        })
        .map((e) => `${e.tagName} "${(e.textContent ?? '').trim().slice(0, 25)}"`);
      return { sayfa, ogeler };
    });
    if (tasma.sayfa > 1) tasanlar.push(`${yol}: sayfa ${tasma.sayfa}px`);
    for (const o of tasma.ogeler.slice(0, 4)) tasanlar.push(`${yol}: ${o}`);
  }
  expect(tasanlar).toEqual([]);
});
