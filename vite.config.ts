import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { UYGULAMA_ADI } from './src/lib/uygulama.ts';

// Uygulama her yerde (GitHub Pages alt klasörü, Netlify, kendi bilgisayar) çalışsın diye
// göreli yol kullanıyoruz. `--mode android` Android uygulamasının içine konan dosyaları üretir.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    react(),
    VitePWA({
      // Android uygulamasında dosyalar zaten telefonda; önbellek, güncellemeden sonra eski sürümü gösterirdi
      disable: mode === 'android',
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: UYGULAMA_ADI,
        short_name: UYGULAMA_ADI,
        description: 'Özel ders, ödeme ve koçluk takibi',
        lang: 'tr',
        dir: 'ltr',
        start_url: './#/bugun',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FBFCFE',
        theme_color: '#2446A6',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  // İki sürüm aynı anda çalışırken (uçtan uca testler) birbirinin önbelleğini bozmasın
  cacheDir: mode === 'android' ? 'node_modules/.vite-android' : 'node_modules/.vite',
  build: { outDir: mode === 'android' ? 'dist-android' : 'dist' },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
