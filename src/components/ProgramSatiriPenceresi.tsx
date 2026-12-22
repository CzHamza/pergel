import { useEffect, useState } from 'react';
import { CalendarClock, Check, Trash2 } from 'lucide-react';
import { Pencere } from './Pencere';
import { GUN_SECENEKLERI, GunlerSecici, SaatSecici, Secimler, SureSecici, TarihAlani } from './Alanlar';
import { onayIste } from './Onay';
import { islemler, useDepo } from '../store/depo';
import { programCakismasi } from '../domain/program';
import type { DersTuru, Gun, Ogrenci, ProgramSatiri } from '../domain/types';
import { bugun, GUN_ADLARI, sureYazi, uzunTarih } from '../lib/tarih';

/** Haftalık ders saatini ekleme / değiştirme / kaldırma */
export function ProgramSatiriPenceresi({ ogrenci, satir, onKapat }: { ogrenci: Ogrenci; satir: ProgramSatiri | 'yeni' | null; onKapat: () => void }) {
  const veri = useDepo((s) => s.veri);
  const yeni = satir === 'yeni';
  const mevcut = satir && satir !== 'yeni' ? satir : null;
  // Yeni eklerken birden fazla gün olabilir; değiştirirken hep tek gün
  const [gunler, setGunler] = useState<Gun[]>([]);
  const [saat, setSaat] = useState('');
  const [sure, setSure] = useState(90);
  const [tur, setTur] = useState<DersTuru>('ders');
  const [gecerlilik, setGecerlilik] = useState(bugun());
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    if (!satir) return;
    setGunler(mevcut ? [mevcut.gun] : []);
    setSaat(mevcut?.saat ?? '');
    setSure(mevcut?.sureDk ?? 90);
    setTur(mevcut?.tur ?? 'ders');
    setGecerlilik(mevcut && mevcut.baslangic > bugun() ? mevcut.baslangic : bugun());
    setHata(null);
  }, [satir]); // eslint-disable-line react-hooks/exhaustive-deps

  const cakisma = saat ? gunler.flatMap((gun) => programCakismasi(veri, gun, saat, sure, gecerlilik, mevcut?.id).map((c) => ({ ...c, gun }))) : [];
  const degisti = !mevcut || mevcut.gun !== gunler[0] || mevcut.saat !== saat || mevcut.sureDk !== sure || mevcut.tur !== tur;

  const kaydet = () => {
    if (!gunler.length) return setHata('Günü seçin');
    if (!saat) return setHata('Saati seçin');
    if (mevcut) islemler.programSatiriDegistir(mevcut.id, { gun: gunler[0], saat, sureDk: sure, tur }, gecerlilik);
    else islemler.programSatirlariEkle(gunler.map((gun) => ({ ogrenciId: ogrenci.id, gun, saat, sureDk: sure, tur, baslangic: gecerlilik })));
    onKapat();
  };

  return (
    <Pencere acik={!!satir} onKapat={onKapat} baslik={yeni ? 'Yeni ders saati' : 'Ders saatini değiştir'} kapatYazisi="Vazgeç">
      <div className="form" style={{ marginTop: 0 }}>
        {mevcut && (
          <p className="ipucu">
            Şu an: her {GUN_ADLARI[mevcut.gun]} {mevcut.saat}, {sureYazi(mevcut.sureDk)}
          </p>
        )}
        {mevcut ? (
          <Secimler etiket="Hangi gün?" secenekler={GUN_SECENEKLERI} deger={gunler[0] ?? null} onDegis={(g) => { setGunler([g]); setHata(null); }} sutun="ikili" />
        ) : (
          <GunlerSecici deger={gunler} onDegis={(g) => { setGunler(g); setHata(null); }} />
        )}
        <SaatSecici etiket="Saat kaçta?" deger={saat} onDegis={(s) => { setSaat(s); setHata(null); }} />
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
        <TarihAlani etiket={yeni ? 'Hangi tarihten itibaren?' : 'Değişiklik hangi tarihten itibaren geçerli?'} deger={gecerlilik} onDegis={setGecerlilik} hizli="gelecek" />
        {!yeni && <p className="ipucu">Bu tarihten önceki dersler eski saatiyle kalır, ödemeler bozulmaz.</p>}
        {cakisma.length > 0 && (
          <div className="uyari uyari--sari" role="alert">
            <CalendarClock aria-hidden />
            <span>
              <span className="uyari__baslik">Bu saatte başka dersiniz var</span>
              {cakisma.map((c) => `${veri.ogrenciler.find((o) => o.id === c.ogrenciId)?.ad} (${GUN_ADLARI[c.gun]} ${c.saat})`).join(', ')}
            </span>
          </div>
        )}
        {hata && <p className="alan__hata" role="alert">{hata}</p>}
        <button type="button" className="dugme dugme--ana dugme--tam" onClick={kaydet} disabled={!degisti && !!mevcut}>
          <Check aria-hidden /> {yeni ? (gunler.length > 1 ? `${gunler.length} ders saatini ekle` : 'Ders saatini ekle') : 'Değişikliği kaydet'}
        </button>
        {mevcut && (
          <button
            type="button"
            className="dugme dugme--tehlike-cizgi dugme--tam"
            onClick={async () => {
              const evet = await onayIste({
                baslik: 'Bu ders saati kaldırılsın mı?',
                metin: `Her ${GUN_ADLARI[mevcut.gun]} ${mevcut.saat} dersi ${uzunTarih(gecerlilik)} itibarıyla programdan kalkar. Geçmiş dersler silinmez.`,
                evet: 'Evet, kaldır',
                tehlikeli: true,
              });
              if (evet) {
                islemler.programSatiriKaldir(mevcut.id, gecerlilik);
                onKapat();
              }
            }}
          >
            <Trash2 aria-hidden /> Bu ders saatini kaldır
          </button>
        )}
      </div>
    </Pencere>
  );
}
