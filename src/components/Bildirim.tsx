import { useEffect, useRef } from 'react';
import { CircleCheck, Info, TriangleAlert, Undo2 } from 'lucide-react';
import { useDepo } from '../store/depo';

/** Her işlemden sonra altta çıkan "Kaydedildi — Geri al" bildirimi */
export function Bildirim({ sekmesiz }: { sekmesiz: boolean }) {
  const bildirim = useDepo((s) => s.bildirim);
  const geriAl = useDepo((s) => s.geriAl);
  const kapat = useDepo((s) => s.bildirimKapat);
  const zamanlayici = useRef<number | undefined>(undefined);

  const baslat = () => {
    window.clearTimeout(zamanlayici.current);
    // Yaşlı kullanıcılar için uzun süre: geri alınabilirse 10 sn, değilse 6 sn
    zamanlayici.current = window.setTimeout(kapat, bildirim?.geriAlinabilir ? 10000 : 6000);
  };

  useEffect(() => {
    if (!bildirim) return;
    baslat();
    return () => window.clearTimeout(zamanlayici.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bildirim?.id]);

  return (
    <div aria-live="polite" role="status">
      {bildirim && (
        <div
          key={bildirim.id}
          className={`bildirim ${sekmesiz ? 'bildirim--sekmesiz' : ''} ${bildirim.tur === 'hata' ? 'bildirim--hata' : ''}`}
          // Yalnızca gerçek fare üstündeyken bekler; telefonda dokunuş bildirimi ekranda takılı bırakmasın
          onPointerEnter={(e) => e.pointerType === 'mouse' && window.clearTimeout(zamanlayici.current)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && baslat()}
          onKeyUp={() => window.clearTimeout(zamanlayici.current)}
          onBlur={baslat}
        >
          {bildirim.tur === 'basari' ? (
            <CircleCheck aria-hidden />
          ) : bildirim.tur === 'hata' ? (
            <TriangleAlert aria-hidden />
          ) : (
            <Info aria-hidden />
          )}
          <span className="bildirim__metin">
            {bildirim.mesaj}
            {bildirim.tur === 'basari' && <span className="gizli"> Kaydedildi.</span>}
          </span>
          {bildirim.geriAlinabilir && (
            <button type="button" className="dugme" onClick={geriAl}>
              <Undo2 aria-hidden /> Geri al
            </button>
          )}
        </div>
      )}
    </div>
  );
}
