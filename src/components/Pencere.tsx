import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { pencereGecmisiAc } from '../lib/rota';

interface Props {
  acik: boolean;
  onKapat: () => void;
  baslik: ReactNode;
  children: ReactNode;
  /** Kapat düğmesinin yazısı */
  kapatYazisi?: string;
}

/**
 * Ekranın altından açılan pencere. Telefonun geri tuşu, "Kapat" düğmesi ya da
 * dışarıya dokunmak pencereyi kapatır.
 */
export function Pencere({ acik, onKapat, baslik, children, kapatYazisi = 'Kapat' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const baslikId = useId();
  const kapatRef = useRef(onKapat);
  kapatRef.current = onKapat;

  useEffect(() => {
    const d = ref.current;
    if (!acik || !d) return;
    if (!d.open) {
      try {
        d.showModal();
      } catch {
        d.setAttribute('open', '');
      }
    }
    const gecmisiKapat = pencereGecmisiAc(() => kapatRef.current());
    return () => {
      gecmisiKapat();
      if (d.open) d.close();
    };
  }, [acik]);

  if (!acik) return null;

  return (
    <dialog
      ref={ref}
      className="pencere"
      aria-labelledby={baslikId}
      onCancel={(e) => {
        e.preventDefault();
        onKapat();
      }}
      onClick={(e) => {
        // Arka plana (pencerenin dışına) dokunulunca kapat
        if (e.target === ref.current) onKapat();
      }}
    >
      <div className="pencere__ic">
        <div className="pencere__baslik">
          <h2 id={baslikId}>{baslik}</h2>
          <button type="button" className="kapat-dugmesi" onClick={onKapat}>
            <X aria-hidden size={20} style={{ verticalAlign: '-4px' }} /> {kapatYazisi}
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
