import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { useDepo } from '../store/depo';
import type { Ogrenci } from '../domain/types';

export function basHarfler(ad: string): string {
  return ad
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase('tr-TR') ?? '')
    .join('');
}

export function BasHarf({ ogrenci }: { ogrenci: Pick<Ogrenci, 'ad' | 'renk'> }) {
  return (
    <span className="bas-harf" style={{ background: ogrenci.renk }} aria-hidden>
      {basHarfler(ogrenci.ad)}
    </span>
  );
}

export function sinifYazi(o: Pick<Ogrenci, 'sinif'>): string {
  if (o.sinif === 'mezun') return 'Mezun';
  if (o.sinif === 'diger') return 'Diğer';
  return `${o.sinif}. sınıf`;
}

/** Büyük satırlarla öğrenci seçme listesi (aktif öğrenciler, ada göre) */
export function OgrenciListesiSecici({
  onSec,
  filtre,
  ek,
  oncelik,
}: {
  onSec: (id: string) => void;
  filtre?: (o: Ogrenci) => boolean;
  /** Satırın altına eklenecek bilgi (ör. borç) */
  ek?: (o: Ogrenci) => ReactNode;
  /** Büyük değer üstte; eşitse ada göre */
  oncelik?: (o: Ogrenci) => number;
}) {
  const ogrenciler = useDepo((s) => s.veri.ogrenciler)
    .filter((o) => !o.ayrilisTarihi && (!filtre || filtre(o)))
    .sort((a, b) => (oncelik ? oncelik(b) - oncelik(a) : 0) || a.ad.localeCompare(b.ad, 'tr'));
  if (!ogrenciler.length) return <p className="ipucu">Henüz öğrenci yok.</p>;
  return (
    <ul className="liste">
      {ogrenciler.map((o) => (
        <li key={o.id}>
          <button type="button" className="satir-dugme" onClick={() => onSec(o.id)}>
            <BasHarf ogrenci={o} />
            <span className="satir__govde">
              <span className="satir__ad">{o.ad}</span>
              <span className="satir__alt" style={{ display: 'block' }}>{sinifYazi(o)}</span>
              {ek?.(o)}
            </span>
            <ChevronRight aria-hidden className="ok" />
          </button>
        </li>
      ))}
    </ul>
  );
}
