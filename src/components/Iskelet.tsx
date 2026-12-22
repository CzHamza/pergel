import type { ReactNode } from 'react';
import { CalendarRange, ChevronLeft, CircleHelp, Sun, Target, Users, Wallet } from 'lucide-react';
import { geri, git } from '../lib/rota';

export function Baslik(p: {
  baslik: string;
  alt?: ReactNode;
  geriYolu?: string;
  /** Geri düğmesi sayfadan çıkmak yerine bunu yapsın (ör. bir önceki adım) */
  onGeri?: () => void;
  onYardim?: () => void;
  sag?: ReactNode;
  defter?: boolean;
}) {
  const dugmeler = (p.sag || p.onYardim) && (
    <div className="baslik__dugmeler">
      {p.sag}
      {p.onYardim && (
        <button type="button" className="yardim-dugmesi" onClick={p.onYardim}>
          <CircleHelp aria-hidden size={22} /> Yardım
        </button>
      )}
    </div>
  );

  // Alt sayfalar: üstte sabit Geri çubuğu, altında tam genişlikte başlık
  if (p.geriYolu) {
    const geriYolu = p.geriYolu;
    return (
      <>
        <div className="ust-cubuk">
          <button type="button" className="geri-dugmesi" onClick={p.onGeri ?? (() => geri(geriYolu))}>
            <ChevronLeft aria-hidden size={26} /> Geri
          </button>
          {dugmeler}
        </div>
        <header className="baslik baslik--alt-sayfa">
          <h1 className="baslik__metin">{p.baslik}</h1>
          {p.alt && <p className="baslik__alt">{p.alt}</p>}
        </header>
      </>
    );
  }

  return (
    <header className={`baslik ${p.defter ? 'baslik--defter' : ''}`}>
      <h1 className="baslik__metin">{p.baslik}</h1>
      {dugmeler}
      {p.alt && <p className="baslik__alt">{p.alt}</p>}
    </header>
  );
}

const SEKMELER = [
  { yol: '/bugun', etiket: 'Bugün', Simge: Sun },
  { yol: '/hafta', etiket: 'Program', Simge: CalendarRange },
  { yol: '/ogrenciler', etiket: 'Öğrenci', Simge: Users },
  { yol: '/odemeler', etiket: 'Ödeme', Simge: Wallet },
  { yol: '/kocluk', etiket: 'Koçluk', Simge: Target },
];

export function Sekmeler({ aktif }: { aktif: string }) {
  return (
    <nav className="sekmeler" aria-label="Ana bölümler">
      {SEKMELER.map(({ yol, etiket, Simge }) => {
        const secili = aktif === yol || aktif.startsWith(`${yol}/`);
        return (
          <a
            key={yol}
            href={`#${yol}`}
            className="sekme"
            aria-current={secili ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              // Açık olan sekmeye tekrar dokununca sayfanın başına döner
              if (aktif === yol) window.scrollTo({ top: 0, behavior: 'smooth' });
              else git(yol, { degistir: true });
            }}
          >
            <span className="sekme__simge">
              <Simge aria-hidden strokeWidth={secili ? 2.5 : 2} />
            </span>
            {etiket}
          </a>
        );
      })}
    </nav>
  );
}

export function BosDurum(p: { Simge: React.ComponentType<{ 'aria-hidden'?: boolean }>; baslik: string; metin?: ReactNode; children?: ReactNode }) {
  return (
    <div className="bos">
      <p.Simge aria-hidden />
      <h2>{p.baslik}</h2>
      {p.metin && <p>{p.metin}</p>}
      {p.children}
    </div>
  );
}
