import { defineConfig, devices } from '@playwright/test';

// Uçtan uca testler: telefon boyutunda, bilgisayarda kurulu Edge (ya da KANAL=chrome) ile çalışır.
// Çalıştırma: npm run e2e
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  // Testler birbirinden bağımsız (her biri temiz bir tarayıcıda açılır)
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list']],
  use: {
    ...devices['Pixel 7'],
    channel: process.env.KANAL ?? 'msedge',
    baseURL: 'http://localhost:5173',
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    // Bulunamayan bir düğme bütün süreyi beklemesin
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
  },
  // 5173: internet sitesi, 5174: Android uygulamasının arayüzü (android.spec.ts)
  webServer: ['--port 5173', '--port 5174 --mode android'].map((ayar) => ({
    command: `npx vite --strictPort ${ayar}`,
    url: `http://localhost:${ayar.slice(7, 11)}`,
    reuseExistingServer: true,
    timeout: 60_000,
  })),
});
