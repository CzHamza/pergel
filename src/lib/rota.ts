import { useEffect, useRef, useState } from 'react';

/**
 * Basit hash yönlendirici. Telefonun "geri" tuşu uygulama içinde bir önceki ekrana döner;
 * uygulama doğrudan bir alt sayfadan açıldıysa "Geri" düğmesi ana sayfaya götürür.
 *
 * Açık pencereler ve "geri tuşunu yakalayan" formlar tarayıcı geçmişine birer kayıt ekler.
 * Kapanan pencerenin kaydı geçmişte kalırsa geri tuşu bir kere boşa basılmış gibi olur;
 * bu yüzden kapananların kayıtları burada tek yerden geri sarılır.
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

// ---------- Geçmişte atlama (history.go eşzamansızdır, sıraya konur) ----------

/** Hâlâ açık olan pencerelerin kimlikleri */
const acikPencereler = new Set<string>();
let bekleyen: { sonra: () => void; gecir: boolean; zaman: number } | null = null;
const kuyruk: (() => void)[] = [];

function sirala(f: () => void) {
  if (bekleyen) kuyruk.push(f);
  else f();
}

function tamamla() {
  const b = bekleyen;
  if (!b) return;
  bekleyen = null;
  window.clearTimeout(b.zaman);
  b.sonra();
  while (kuyruk.length && !bekleyen) kuyruk.shift()!();
}

/** `adim` kayıt geri gider, varınca `sonra` çalışır. `gecir`: olayı diğer dinleyiciler de görsün mü? */
function atla(adim: number, sonra: () => void = () => {}, gecir = false) {
  // popstate hiç gelmezse (geçmiş yetersizse) kilitlenmesin
  bekleyen = { sonra, gecir, zaman: window.setTimeout(tamamla, 1000) };
  history.go(-adim);
}

/** Geçmişin ucunda kapanmış pencerelere ait kayıt varsa geri sarar */
function kapananlariTemizle() {
  sirala(() => {
    const p = durum().pencereler ?? [];
    let n = 0;
    while (n < p.length && !acikPencereler.has(p[p.length - 1 - n])) n++;
    if (n) atla(n);
  });
}

if (typeof window !== 'undefined') {
  // Bu dinleyici diğerlerinden önce eklenir; ara duraklar başka yerlere sızmaz
  window.addEventListener('popstate', (e) => {
    if (bekleyen) {
      if (!bekleyen.gecir) e.stopImmediatePropagation();
      tamamla();
      return;
    }
    kapananlariTemizle();
  });
  // Pencere açıkken sayfa yenilendiyse eski pencere kaydı geçmişte kalmıştır
  if (durum().pencereler?.length) window.setTimeout(kapananlariTemizle, 0);
}

// ---------- Sayfalar arası geçiş ----------

export function git(yol: string, secenek: { degistir?: boolean } = {}) {
  sirala(() => {
    const uygula = () => {
      const derinlik = durum().derinlik ?? 0;
      if (secenek.degistir) history.replaceState({ derinlik }, '', `#${yol}`);
      else history.pushState({ derinlik: derinlik + 1 }, '', `#${yol}`);
      window.dispatchEvent(new Event(OLAY));
      window.scrollTo({ top: 0 });
    };
    // Açık pencerelerin kayıtları önce geri sarılır, sonra sayfa değişir
    const acik = durum().pencereler?.length ?? 0;
    if (acik) atla(acik, uygula);
    else uygula();
  });
}

export function geri(yedekYol = '/bugun') {
  sirala(() => {
    const s = durum();
    if ((s.derinlik ?? 0) <= 0) return git(yedekYol, { degistir: true });
    // Bilerek çıkılıyor: açık pencere ve formlar "geri tuşuna basıldı" sanmasın
    const acik = s.pencereler ?? [];
    acik.forEach((id) => acikPencereler.delete(id));
    atla(acik.length + 1, undefined, true);
  });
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

// ---------- Geri tuşunu yakalama ----------

// Kimlikler sayfa yenilense de tekrar etmesin (geçmişte eski kayıtlar durabilir)
const oturum = Math.random().toString(36).slice(2, 8);
let pencereSayac = 0;

/** Pencere açıldığında geçmişe kayıt ekler; geri tuşu pencereyi kapatır. Dönen işlev pencere kapanınca çağrılır. */
export function pencereGecmisiAc(onKapat: () => void): () => void {
  const id = `${oturum}-${++pencereSayac}`;
  acikPencereler.add(id);
  sirala(() => {
    const s = durum();
    history.pushState({ ...s, pencereler: [...(s.pencereler ?? []), id] }, '', location.href);
  });
  const dinleyici = () => {
    if (!acikPencereler.has(id) || durum().pencereler?.includes(id)) return;
    acikPencereler.delete(id);
    onKapat();
  };
  window.addEventListener('popstate', dinleyici);
  return () => {
    window.removeEventListener('popstate', dinleyici);
    acikPencereler.delete(id);
    // Aynı anda birden çok pencere kapanabilir (onay + altındaki pencere): hepsi birlikte geri sarılır
    queueMicrotask(kapananlariTemizle);
  };
}

/** `aktif` iken telefonun geri tuşu sayfadan çıkmaz, `onGeri` çalışır (ör. yarım kalmış form) */
export function useGeriTusu(aktif: boolean, onGeri: () => void) {
  const ref = useRef(onGeri);
  ref.current = onGeri;
  const [tur, setTur] = useState(0);
  useEffect(() => {
    if (!aktif) return;
    return pencereGecmisiAc(() => {
      setTur((t) => t + 1); // kayıt harcandı; yenisi eklenir
      ref.current();
    });
  }, [aktif, tur]);
}
