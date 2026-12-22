import { useEffect, useState } from 'react';
import { CalendarClock, Check } from 'lucide-react';
import { Pencere } from './Pencere';
import { SaatSecici, Secimler, SureSecici, TarihAlani } from './Alanlar';
import { islemler, useDepo } from '../store/depo';
import { gunCakismasi } from '../domain/program';
import type { DersKaydi, DersTuru } from '../domain/types';
import { bugun, uzunTarih } from '../lib/tarih';
import { OgrenciListesiSecici } from './OgrenciSecici';

/** Programda olmayan tek seferlik ders ya da telafi dersi ekler */
export function EkDersPenceresi(p: {
  acik: boolean;
  onKapat: () => void;
  ogrenciId?: string;
  tarih?: string;
  /** Telafisi yapılan ders */
  telafiIcin?: DersKaydi;
}) {
  const veri = useDepo((s) => s.veri);
  const [ogrenciId, setOgrenciId] = useState<string | undefined>(p.ogrenciId);
  const [tarih, setTarih] = useState(p.tarih ?? bugun());
  const [saat, setSaat] = useState(p.telafiIcin?.saat ?? '17:00');
  const [sure, setSure] = useState(p.telafiIcin?.sureDk ?? 60);
  const [tur, setTur] = useState<DersTuru>(p.telafiIcin?.tur ?? 'ders');

  const haftalikDersi = (id?: string) => veri.program.find((s) => s.ogrenciId === id && !s.bitis && s.tur === 'ders');

  useEffect(() => {
    if (!p.acik) return;
    const oid = p.telafiIcin?.ogrenciId ?? p.ogrenciId;
    setOgrenciId(oid);
    setTarih(p.tarih ?? bugun());
    const ilkSatir = haftalikDersi(oid);
    setSaat(p.telafiIcin?.saat ?? ilkSatir?.saat ?? '17:00');
    setSure(p.telafiIcin?.sureDk ?? ilkSatir?.sureDk ?? 60);
    setTur(p.telafiIcin?.tur ?? 'ders');
  }, [p.acik]); // eslint-disable-line react-hooks/exhaustive-deps

  const ogrenci = veri.ogrenciler.find((o) => o.id === ogrenciId);
  const cakisma = ogrenciId ? gunCakismasi(veri, tarih, saat, sure, bugun()) : [];

  return (
    <Pencere acik={p.acik} onKapat={p.onKapat} baslik={p.telafiIcin ? 'Telafi dersi ekle' : 'Ek ders ekle'} kapatYazisi="Vazgeç">
      {!ogrenci ? (
        <>
          <p style={{ marginBottom: '0.75rem' }}>Hangi öğrenci için?</p>
          <OgrenciListesiSecici onSec={(id) => {
            setOgrenciId(id);
            const ilk = haftalikDersi(id);
            setSaat(ilk?.saat ?? '17:00');
            setSure(ilk?.sureDk ?? 60);
            // Önceki öğrenci için "koçluk" seçilmiş olabilir; bu öğrencide ücretsiz ders oluşmasın
            setTur('ders');
          }} />
        </>
      ) : (
        <div className="form" style={{ marginTop: 0 }}>
          <div className="kutu" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <strong>{ogrenci.ad}</strong>
            {!p.ogrenciId && !p.telafiIcin && (
              <button type="button" className="dugme dugme--sade dugme--kucuk" onClick={() => setOgrenciId(undefined)}>
                Değiştir
              </button>
            )}
          </div>
          {p.telafiIcin && (
            <p className="ipucu">
              {uzunTarih(p.telafiIcin.tarih)} günü yapılamayan dersin telafisi
            </p>
          )}
          <TarihAlani etiket="Hangi gün?" deger={tarih} onDegis={setTarih} hizli="gelecek" />
          <SaatSecici etiket="Saat kaçta?" deger={saat} onDegis={setSaat} />
          <SureSecici deger={sure} onDegis={setSure} />
          {ogrenci.kocluk?.aktif && (
            <Secimler
              etiket="Ders mi, koçluk görüşmesi mi?"
              secenekler={[
                { deger: 'ders', etiket: 'Ders' },
                { deger: 'kocluk', etiket: 'Koçluk' },
              ]}
              deger={tur}
              onDegis={setTur}
              sutun="ikili"
            />
          )}
          {cakisma.length > 0 && (
            <div className="uyari uyari--sari" role="alert">
              <CalendarClock aria-hidden />
              <span>
                <span className="uyari__baslik">Bu saatte başka ders var</span>
                {cakisma.map((c) => `${veri.ogrenciler.find((o) => o.id === c.ogrenciId)?.ad ?? ''} (${c.saat})`).join(', ')}. Yine de ekleyebilirsiniz.
              </span>
            </div>
          )}
          <button
            type="button"
            className="dugme dugme--ana dugme--tam"
            onClick={() => {
              islemler.ekDersEkle(
                {
                  ogrenciId: ogrenci.id,
                  tarih,
                  saat,
                  sureDk: sure,
                  tur,
                  durum: 'planli',
                  yerineGectigiDersId: p.telafiIcin?.id,
                },
                p.telafiIcin ? `${ogrenci.ad}: telafi dersi eklendi` : `${ogrenci.ad}: ek ders eklendi`,
              );
              p.onKapat();
            }}
          >
            <Check aria-hidden /> Dersi ekle
          </button>
        </div>
      )}
    </Pencere>
  );
}
