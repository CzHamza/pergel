import { useMemo, useState } from 'react';
import { Check, CircleCheck, MessageCircle } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { MetinAlani, Secimler, TarihAlani, TutarAlani, ilkHatayaGit } from '../components/Alanlar';
import { YONTEM_SECENEKLERI } from '../components/OdemePenceresi';
import { odemeTutariHatasi } from '../domain/odeme';
import { iletisim } from '../domain/ogrenci';
import { OgrenciListesiSecici } from '../components/OgrenciSecici';
import { islemler, useDepo } from '../store/depo';
import { ogrenciHesabi } from '../domain/hesap';
import type { OdemeYontemi } from '../domain/types';
import { bugun } from '../lib/tarih';
import { tl, tutarOku, tutarYaz } from '../lib/para';
import { geri, git, useGeriTusu } from '../lib/rota';
import { whatsappLinki } from '../lib/telefon';
import { whatsappAc } from '../lib/paylas';
import { odemeAlindiMesaji } from '../domain/mesajlar';

export function OdemeAl({ ogrenciId }: { ogrenciId?: string }) {
  const veri = useDepo((s) => s.veri);
  const [secilen, setSecilen] = useState<string | undefined>(ogrenciId);
  const o = veri.ogrenciler.find((x) => x.id === secilen);
  const h = useMemo(() => (o ? ogrenciHesabi(veri, o.id, bugun()) : null), [veri, o]);
  const bakiyeler = useMemo(() => new Map(veri.ogrenciler.map((x) => [x.id, ogrenciHesabi(veri, x.id, bugun()).bakiye])), [veri]);
  const [tutar, setTutar] = useState(() => {
    // Öğrenci belliyse borcun tamamı kendiliğinden yazılır
    const b = ogrenciId ? ogrenciHesabi(useDepo.getState().veri, ogrenciId, bugun()).bakiye : 0;
    return b > 0 ? tutarYaz(b) : '';
  });
  const [tarih, setTarih] = useState(bugun());
  const [yontem, setYontem] = useState<OdemeYontemi>('nakit');
  const [not, setNot] = useState('');
  const [hataGoster, setHataGoster] = useState(false);
  const [kaydedilenId, setKaydedilenId] = useState<string | null>(null);
  // Kayıt "Geri al" ile silinirse form yeniden açılır
  const kaydedilen = veri.odemeler.find((x) => x.id === kaydedilenId);
  // Öğrenci listeden seçildiyse geri tuşu listeye döner
  const listeyeDonulur = !ogrenciId && !!o && !kaydedilen;
  useGeriTusu(listeyeDonulur, () => setSecilen(undefined));

  const hata = odemeTutariHatasi(tutar);

  if (kaydedilen && o) {
    const kisi = iletisim(o);
    const yeniHesap = ogrenciHesabi(veri, o.id, bugun());
    return (
      <>
        <Baslik baslik="Ödeme kaydedildi" />
        <main className="sayfa sayfa--sekmesiz">
          <div className="bos">
            <CircleCheck aria-hidden style={{ color: 'var(--yesil)' }} />
            <h2>
              {o.ad}: {tl(kaydedilen.tutar)} kaydedildi
            </h2>
            <p>
              {yeniHesap.bakiye > 0.009
                ? `Kalan borç: ${tl(yeniHesap.bakiye)}`
                : yeniHesap.bakiye < -0.009
                  ? `${tl(-yeniHesap.bakiye)} fazla ödedi, sonraki derslerden düşülecek.`
                  : 'Hesabı tamam, borcu kalmadı.'}
            </p>
          </div>
          <div className="dugme-yigini">
            {kisi && (
              <button
                type="button"
                className="dugme dugme--whatsapp dugme--tam"
                onClick={() => whatsappAc(whatsappLinki(kisi.telefon, odemeAlindiMesaji({ ogrenci: o, ogretmen: veri.ayarlar.ogretmenAdi, tutar: kaydedilen.tutar, tarih: kaydedilen.tarih }))!)}
              >
                <MessageCircle aria-hidden /> {kisi.kimeYazi} "ödemeyi aldım" yaz
              </button>
            )}
            <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => geri('/odemeler')}>
              Tamam
            </button>
            <button
              type="button"
              className="dugme dugme--ikincil dugme--tam"
              onClick={() => {
                setKaydedilenId(null);
                setSecilen(undefined);
                setTutar('');
                setNot('');
                git('/odeme-al', { degistir: true });
              }}
            >
              Başka bir ödeme daha gir
            </button>
          </div>
        </main>
      </>
    );
  }

  if (!o) {
    return (
      <>
        <Baslik baslik="Ödeme aldım" alt="Kimden ödeme aldınız?" geriYolu="/odemeler" />
        <main className="sayfa sayfa--sekmesiz">
          <div style={{ marginTop: '1rem' }}>
            <OgrenciListesiSecici
              onSec={(id) => {
                setSecilen(id);
                const hh = ogrenciHesabi(veri, id, bugun());
                setTutar(hh.bakiye > 0 ? tutarYaz(hh.bakiye) : '');
              }}
              oncelik={(x) => Math.max(0, bakiyeler.get(x.id) ?? 0)}
              ek={(x) => {
                const b = bakiyeler.get(x.id) ?? 0;
                return b > 0.009 ? (
                  <span className="borc" style={{ display: 'block' }}>
                    {tl(b)} borcu var
                  </span>
                ) : null;
              }}
            />
          </div>
        </main>
      </>
    );
  }

  const kaydet = () => {
    if (hata) {
      setHataGoster(true);
      ilkHatayaGit();
      return;
    }
    const t = tutarOku(tutar)!;
    setKaydedilenId(islemler.odemeEkle({ ogrenciId: o.id, tarih, tutar: t, yontem, not: not.trim() || undefined }, o.ad));
  };

  return (
    <>
      <Baslik baslik="Ödeme aldım" alt={o.ad} geriYolu="/odemeler" onGeri={listeyeDonulur ? () => setSecilen(undefined) : undefined} />
      <main className="sayfa sayfa--sekmesiz">
        <div className="form">
          {h && (
            <div className="kutu">
              {h.bakiye > 0.009 ? (
                <>
                  Şu anki borcu: <span className="borc">{tl(h.bakiye)}</span>
                </>
              ) : (
                <>Borcu yok. Peşin ödeme olarak kaydedebilirsiniz.</>
              )}
            </div>
          )}
          <TutarAlani
            etiket="Ne kadar ödedi?"
            deger={tutar}
            onDegis={setTutar}
            hata={hataGoster ? hata : null}
            ipucu={h && h.bakiye > 0 ? 'Kutuya borcun tamamını yazdık. Daha az ödediyse rakamı değiştirin.' : undefined}
          />
          {h && h.bakiye > 0 && tutarOku(tutar) !== h.bakiye && (
            <button type="button" className="dugme dugme--sade dugme--kucuk" onClick={() => setTutar(tutarYaz(h.bakiye))}>
              Borcun tamamını yaz ({tl(h.bakiye)})
            </button>
          )}
          <Secimler
            etiket="Nasıl ödedi?"
            secenekler={YONTEM_SECENEKLERI}
            deger={yontem}
            onDegis={setYontem}
            sutun="uclu"
          />
          <TarihAlani etiket="Hangi gün?" deger={tarih} onDegis={setTarih} hizli="gecmis" />
          <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onDegis={setNot} yerTutucu="ör. Aralık ayı" />
        </div>
      </main>
      <div className="alt-eylemler">
        <button type="button" className="dugme dugme--ikincil" onClick={() => (ogrenciId ? geri('/odemeler') : setSecilen(undefined))}>
          {ogrenciId ? 'Vazgeç' : 'Geri'}
        </button>
        <button type="button" className="dugme dugme--basari" onClick={kaydet}>
          <Check aria-hidden /> Kaydet
        </button>
      </div>
    </>
  );
}
