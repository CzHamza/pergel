import { BookOpen, Check, Minus, X } from 'lucide-react';
import { Secimler } from './Alanlar';
import { islemler, useDepo } from '../store/depo';
import { konuYazi, ODEV_DURUM_ADLARI, oncekiNotluDers } from '../domain/dersNotu';
import type { DersOlayi } from '../domain/program';
import type { OdevDurumu, Ogrenci } from '../domain/types';
import { bugun, uzunTarih } from '../lib/tarih';

// "Ödevini yapmış mı?" sorusunun cevapları: kısa olsun ki en büyük yazıda da üçü yan yana sığsın
const ODEV_SECENEKLERI: { deger: OdevDurumu; etiket: string }[] = [
  { deger: 'yapti', etiket: 'Evet' },
  { deger: 'yarim', etiket: 'Yarım' },
  { deger: 'yapmadi', etiket: 'Hayır' },
];

export function OdevRozeti({ durum }: { durum: OdevDurumu }) {
  const Simge = { yapti: Check, yarim: Minus, yapmadi: X }[durum];
  const renk = { yapti: 'yesil', yarim: 'turuncu', yapmadi: 'kirmizi' }[durum];
  return (
    <span className={`rozet rozet--${renk}`}>
      <Simge aria-hidden /> Ödev: {ODEV_DURUM_ADLARI[durum].toLocaleLowerCase('tr-TR')}
    </span>
  );
}

/**
 * Ders hafızası: geçen derste ne işlendi, hangi ödev verildi, yapılmış mı?
 * `kisa` (Bugün sayfası): işaretlenen ödevin düğmeleri kaybolur, sayfa kalabalıklaşmaz;
 * değiştirmek için derse dokunulur.
 */
export function GecenDers({ olay, ogrenci, kisa }: { olay: DersOlayi; ogrenci: Ogrenci; kisa?: boolean }) {
  const veri = useDepo((s) => s.veri);
  const onceki = oncekiNotluDers(veri, olay, bugun());
  if (!onceki) return null;
  const konu = konuYazi(onceki);
  return (
    <div className="gecen-ders">
      <div className="gecen-ders__baslik">
        <BookOpen aria-hidden /> Geçen ders: {uzunTarih(onceki.tarih)}
      </div>
      {konu && <div><strong>Konu:</strong> {konu}</div>}
      {onceki.odev && <div><strong>Ödev:</strong> {onceki.odev}</div>}
      {onceki.odev &&
        (kisa && onceki.odevDurumu ? (
          <div style={{ marginTop: '0.375rem' }}>
            <OdevRozeti durum={onceki.odevDurumu} />
          </div>
        ) : (
          <div style={{ marginTop: '0.5rem' }}>
            <Secimler
              etiket="Ödevini yapmış mı?"
              secenekler={ODEV_SECENEKLERI}
              deger={onceki.odevDurumu ?? null}
              onDegis={(v) => {
                if (v !== onceki.odevDurumu) islemler.odevDurumuYaz(onceki.id, v, ogrenci.ad);
              }}
              sutun="uclu"
            />
          </div>
        ))}
    </div>
  );
}
