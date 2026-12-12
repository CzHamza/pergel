import { useEffect, useState } from 'react';

/**
 * Basit hash yönlendirici. Telefonun "geri" tuşu uygulama içinde bir önceki ekrana döner;
 * uygulama doğrudan bir alt sayfadan açıldıysa "Geri" düğmesi ana sayfaya götürür.
 */

const OLAY = 'rota-degisti';

interface GecmisDurumu {
  derinlik?: number;
  pencereler?: string[];
}

const durum = (): GecmisDurumu => (history.state as GecmisDurumu) ?? {};

export function mevcutYol(): string {
  const h = location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : '/bugun';
}

export function git(yol: string, secenek: { degistir?: boolean } = {}) {
  const s = durum();
  const url = `#${yol}`;
  if (secenek.degistir || s.pencereler?.length) {
    // Açık bir pencere varsa onun geçmiş kaydını yeni sayfayla değiştir
    history.replaceState({ derinlik: s.derinlik ?? 0 }, '', url);
  } else {
    history.pushState({ derinlik: (s.derinlik ?? 0) + 1 }, '', url);
  }
  window.dispatchEvent(new Event(OLAY));
  window.scrollTo({ top: 0 });
}

export function geri(yedekYol = '/bugun') {
  if ((durum().derinlik ?? 0) > 0) history.back();
  else git(yedekYol, { degistir: true });
}

export function useYol(): string {
  const [yol, setYol] = useState(mevcutYol);
  useEffect(() => {
    const guncelle = () => setYol(mevcutYol());
    window.addEventListener('popstate', guncelle);
    window.addEventListener('hashchange', guncelle);
    window.addEventListener(OLAY, guncelle);
    return () => {
      window.removeEventListener('popstate', guncelle);
      window.removeEventListener('hashchange', guncelle);
      window.removeEventListener(OLAY, guncelle);
    };
  }, []);
  return yol;
}

// ---------- Pencerelerin geri tuşu ile kapanması ----------

let pencereSayac = 0;

/** Pencere açıldığında geçmişe kayıt ekler; geri tuşu pencereyi kapatır. */
export function pencereGecmisiAc(onKapat: () => void): { id: string; kapat: () => void; temizle: () => void } {
  const id = `p${++pencereSayac}`;
  const s = durum();
  history.pushState({ ...s, pencereler: [...(s.pencereler ?? []), id] }, '', location.href);
  const dinleyici = () => {
    if (!durum().pencereler?.includes(id)) {
      window.removeEventListener('popstate', dinleyici);
      onKapat();
    }
  };
  window.addEventListener('popstate', dinleyici);
  return {
    id,
    /** Pencere düğmeyle kapatıldığında geçmiş kaydını geri al */
    kapat: () => {
      window.removeEventListener('popstate', dinleyici);
      if (durum().pencereler?.at(-1) === id) history.back();
    },
    temizle: () => window.removeEventListener('popstate', dinleyici),
  };
}
