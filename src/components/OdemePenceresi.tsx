import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { Pencere } from './Pencere';
import { MetinAlani, Secimler, TarihAlani, TutarAlani, ilkHatayaGit } from './Alanlar';
import { onayIste } from './Onay';
import { islemler, useDepo } from '../store/depo';
import { ODEME_YONTEMLERI, odemeTutariHatasi } from '../domain/odeme';
import type { Odeme, OdemeYontemi } from '../domain/types';
import { kisaTarih } from '../lib/tarih';
import { tl, tutarOku, tutarYaz } from '../lib/para';

export const YONTEM_SECENEKLERI = (Object.keys(ODEME_YONTEMLERI) as OdemeYontemi[]).map((y) => ({ deger: y, etiket: ODEME_YONTEMLERI[y] }));

/** Kaydedilmiş bir ödemeyi düzeltme ya da silme */
export function OdemePenceresi({ odemeId, onKapat }: { odemeId: string | null; onKapat: () => void }) {
  const odeme = useDepo((s) => s.veri.odemeler.find((o) => o.id === odemeId));
  return (
    <Pencere acik={!!odeme} onKapat={onKapat} baslik="Ödemeyi düzelt" kapatYazisi="Vazgeç">
      {odeme && <OdemeFormu key={odeme.id} odeme={odeme} onKapat={onKapat} />}
    </Pencere>
  );
}

function OdemeFormu({ odeme, onKapat }: { odeme: Odeme; onKapat: () => void }) {
  const ad = useDepo((s) => s.veri.ogrenciler.find((o) => o.id === odeme.ogrenciId)?.ad ?? '');
  const [tutar, setTutar] = useState(tutarYaz(odeme.tutar));
  const [tarih, setTarih] = useState(odeme.tarih);
  const [yontem, setYontem] = useState<OdemeYontemi>(odeme.yontem);
  const [not, setNot] = useState(odeme.not ?? '');
  const [hataGoster, setHataGoster] = useState(false);
  const hata = odemeTutariHatasi(tutar);

  const kaydet = () => {
    if (hata) {
      setHataGoster(true);
      return ilkHatayaGit();
    }
    islemler.odemeGuncelle(odeme.id, { tutar: tutarOku(tutar)!, tarih, yontem, not: not.trim() || undefined });
    onKapat();
  };

  const sil = async () => {
    const evet = await onayIste({
      baslik: 'Bu ödeme silinsin mi?',
      metin: `${ad}, ${kisaTarih(odeme.tarih)}, ${tl(odeme.tutar)}. Silinen tutar yeniden borca eklenir.`,
      evet: 'Evet, sil',
      tehlikeli: true,
    });
    if (!evet) return;
    islemler.odemeSil(odeme.id);
    onKapat();
  };

  return (
    <div className="form" style={{ marginTop: 0 }}>
      <p>
        <strong>{ad}</strong>
      </p>
      <TutarAlani etiket="Ne kadar ödedi?" deger={tutar} onDegis={setTutar} hata={hataGoster ? hata : null} />
      <Secimler etiket="Nasıl ödedi?" secenekler={YONTEM_SECENEKLERI} deger={yontem} onDegis={setYontem} sutun="uclu" />
      <TarihAlani etiket="Hangi gün?" deger={tarih} onDegis={setTarih} hizli="gecmis" />
      <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onDegis={setNot} />
      <div className="dugme-yigini">
        <button type="button" className="dugme dugme--ana dugme--tam" onClick={kaydet}>
          <Check aria-hidden /> Kaydet
        </button>
        <button type="button" className="dugme dugme--tehlike-cizgi dugme--tam" onClick={sil}>
          <Trash2 aria-hidden /> Bu ödemeyi sil
        </button>
      </div>
    </div>
  );
}
