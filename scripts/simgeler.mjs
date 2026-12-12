// Uygulama simgelerini üretir: public/favicon.svg ve PNG simgeler.
// Çalıştırma: node scripts/simgeler.mjs  (bilgisayarda Microsoft Edge ya da Chrome kurulu olmalı)
import { writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const MAVI = '#2446A6';
const KAGIT = '#FBFCFE';
const IZGARA = '#DCE5F1';
const KIRMIZI = '#B3261E';
const YESIL = '#1C7A36';
const FOSFOR = '#FFE066';

/** Kareli defter sayfası + fosforlu kalem + yeşil tik */
function simge({ yuvarlak, olcek = 1.2 }) {
  const cizgiler = [];
  for (let y = 128; y < 404; y += 24) cizgiler.push(`<line x1="136" y1="${y}" x2="376" y2="${y}"/>`);
  for (let x = 152; x < 376; x += 24) cizgiler.push(`<line x1="${x}" y1="104" x2="${x}" y2="408"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" ${yuvarlak ? 'rx="112"' : ''} fill="${MAVI}"/>
  <g transform="translate(256 256) scale(${olcek}) translate(-256 -256)">
  <rect x="136" y="104" width="240" height="304" rx="20" fill="${KAGIT}"/>
  <clipPath id="s"><rect x="136" y="104" width="240" height="304" rx="20"/></clipPath>
  <g clip-path="url(#s)">
    <g stroke="${IZGARA}" stroke-width="2.5">${cizgiler.join('')}</g>
    <rect x="182" y="232" width="194" height="64" fill="${FOSFOR}"/>
    <line x1="182" y1="104" x2="182" y2="408" stroke="${KIRMIZI}" stroke-width="4"/>
  </g>
  <polyline points="206,262 248,304 334,196" fill="none" stroke="${YESIL}" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
}

mkdirSync('public', { recursive: true });
writeFileSync('public/favicon.svg', simge({ yuvarlak: true }));

const tarayici = await chromium.launch({ channel: process.env.KANAL ?? 'msedge' });
const sayfa = await tarayici.newPage();
async function png(dosya, boyut, yuvarlak, olcek) {
  await sayfa.setViewportSize({ width: boyut, height: boyut });
  await sayfa.setContent(
    `<html><body style="margin:0;background:transparent"><div style="width:${boyut}px;height:${boyut}px">${simge({ yuvarlak, olcek }).replace('<svg ', `<svg width="${boyut}" height="${boyut}" `)}</div></body></html>`,
  );
  await sayfa.screenshot({ path: `public/${dosya}`, omitBackground: true, clip: { x: 0, y: 0, width: boyut, height: boyut } });
  console.log('yazıldı:', dosya);
}
await png('icon-192.png', 192, true);
await png('icon-512.png', 512, true);
await png('icon-512-maskable.png', 512, false, 1);
await png('apple-touch-icon.png', 180, false, 1.1);
await tarayici.close();
