/** Ana ekrana ekleme (PWA kurulumu) yardımcıları */
import { ANDROID } from './yerel';

interface KurulumIstegi extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let bekleyenIstek: KurulumIstegi | null = null;
const dinleyiciler = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    bekleyenIstek = e as KurulumIstegi;
    dinleyiciler.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => {
    bekleyenIstek = null;
    dinleyiciler.forEach((f) => f());
  });
}

export function kurulumDinle(f: () => void): () => void {
  dinleyiciler.add(f);
  return () => dinleyiciler.delete(f);
}

export const kurulabilirMi = () => !!bekleyenIstek;

export async function kur(): Promise<boolean> {
  if (!bekleyenIstek) return false;
  await bekleyenIstek.prompt();
  const { outcome } = await bekleyenIstek.userChoice;
  bekleyenIstek = null;
  dinleyiciler.forEach((f) => f());
  return outcome === 'accepted';
}

/** Uygulama ana ekrandan (kurulu olarak) mı açıldı? */
export function kuruluMu(): boolean {
  if (ANDROID) return true;
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function iphoneMu(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

export function telefonMu(): boolean {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
}
