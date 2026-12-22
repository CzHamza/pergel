import { create } from 'zustand';
import { Pencere } from './Pencere';

interface OnayIstegi {
  baslik: string;
  metin?: string;
  evet: string;
  hayir?: string;
  tehlikeli?: boolean;
  /** true = evet, false = ikinci düğme, null = pencere kapatıldı */
  coz: (sonuc: boolean | null) => void;
}

const useOnay = create<{ istek: OnayIstegi | null }>(() => ({ istek: null }));

/** İki seçenekli soru. Pencere seçim yapılmadan kapatılırsa null döner: hiçbir şey yapılmamalı. */
export function secimIste(p: Omit<OnayIstegi, 'coz'>): Promise<boolean | null> {
  return new Promise((coz) => useOnay.setState({ istek: { ...p, coz } }));
}

/** Kullanıcıdan açık bir onay ister. Sonuç: true = evet */
export async function onayIste(p: Omit<OnayIstegi, 'coz'>): Promise<boolean> {
  return (await secimIste(p)) === true;
}

export function OnayPenceresi() {
  const istek = useOnay((s) => s.istek);
  const bitir = (sonuc: boolean | null) => {
    istek?.coz(sonuc);
    useOnay.setState({ istek: null });
  };
  return (
    <Pencere acik={!!istek} onKapat={() => bitir(null)} baslik={istek?.baslik ?? ''} kapatYazisi="Vazgeç">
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
