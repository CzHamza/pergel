import { create } from 'zustand';
import { Pencere } from './Pencere';

interface OnayIstegi {
  baslik: string;
  metin?: string;
  evet: string;
  hayir?: string;
  tehlikeli?: boolean;
  coz: (sonuc: boolean) => void;
}

const useOnay = create<{ istek: OnayIstegi | null }>(() => ({ istek: null }));

/** Kullanıcıdan açık bir onay ister. Sonuç: true = evet */
export function onayIste(p: Omit<OnayIstegi, 'coz'>): Promise<boolean> {
  return new Promise((coz) => useOnay.setState({ istek: { ...p, coz } }));
}

export function OnayPenceresi() {
  const istek = useOnay((s) => s.istek);
  const bitir = (sonuc: boolean) => {
    istek?.coz(sonuc);
    useOnay.setState({ istek: null });
  };
  return (
    <Pencere acik={!!istek} onKapat={() => bitir(false)} baslik={istek?.baslik ?? ''} kapatYazisi="Vazgeç">
      {istek?.metin && <p style={{ marginBottom: '1.25rem' }}>{istek.metin}</p>}
      <div className="dugme-yigini">
        <button
          type="button"
          className={`dugme dugme--tam ${istek?.tehlikeli ? 'dugme--tehlike' : 'dugme--ana'}`}
          onClick={() => bitir(true)}
        >
          {istek?.evet}
        </button>
        <button type="button" className="dugme dugme--tam dugme--ikincil" onClick={() => bitir(false)} autoFocus={istek?.tehlikeli}>
          {istek?.hayir ?? 'Vazgeç'}
        </button>
      </div>
    </Pencere>
  );
}
