import { useEffect, useState } from 'react';
import { CalendarClock, Check, MessageCircle, RotateCcw, Trash2, X } from 'lucide-react';
import { Pencere } from './Pencere';
import { MetinAlani, SaatSecici, TarihAlani } from './Alanlar';
import { onayIste } from './Onay';
import { islemler, useDepo } from '../store/depo';
import type { DersOlayi } from '../domain/program';
import { gunCakismasi, iptalMi } from '../domain/program';
import type { DersDurumu, Ogrenci } from '../domain/types';
import { bitisSaati, bugun, gunEkle, sureYazi, uzunTarih } from '../lib/tarih';
import { whatsappLinki } from '../lib/telefon';
import { whatsappAc } from '../lib/paylas';
import { dersDegisikligiMesaji, dersIptalMesaji, dersSonrasiMesaji } from '../domain/mesajlar';
import { DurumRozeti } from './DurumRozeti';
import { dersUcreti } from '../domain/hesap';
import { tl } from '../lib/para';

type Adim = 'ana' | 'yapilmadi' | 'ertele' | 'not';

/**
 * Bir derse dokununca açılan pencere: yapıldı / yapılmadı, başka güne alma,
 * konu-ödev notu ve veliye WhatsApp mesajı.
 */
export function DersPenceresi({ olay, onKapat, baslangicAdimi = 'ana' }: { olay: DersOlayi | null; onKapat: () => void; baslangicAdimi?: Adim }) {
  const veri = useDepo((s) => s.veri);
  const [adim, setAdim] = useState<Adim>(baslangicAdimi);
  useEffect(() => {
    if (olay) setAdim(baslangicAdimi);
  }, [olay?.anahtar, baslangicAdimi]); // eslint-disable-line react-hooks/exhaustive-deps

  const ogrenci = olay ? veri.ogrenciler.find((o) => o.id === olay.ogrenciId) : undefined;
  // Pencere açıkken değişiklikleri görebilmek için olayı güncel veriden tazele
  const kayit = olay ? veri.dersler.find((d) => d.id === (olay.kayit?.id ?? olay.anahtar)) : undefined;
  const guncel: DersOlayi | null = olay
    ? {
        ...olay,
        kayit: kayit ?? olay.kayit,
        durum: kayit && kayit.durum !== 'planli' ? kayit.durum : olay.otomatik || olay.durum === 'planli' ? olay.durum : olay.durum,
      }
    : null;

  if (!olay || !ogrenci || !guncel) return <Pencere acik={false} onKapat={onKapat} baslik="">{null}</Pencere>;

  const baslik =
    adim === 'yapilmadi' ? 'Ders neden yapılmadı?' : adim === 'ertele' ? 'Dersi hangi güne alalım?' : adim === 'not' ? 'Konu ve ödev' : ogrenci.ad;

  return (
    <Pencere acik={!!olay} onKapat={onKapat} baslik={baslik}>
      {adim === 'ana' && <AnaAdim olay={guncel} ogrenci={ogrenci} setAdim={setAdim} onKapat={onKapat} />}
      {adim === 'yapilmadi' && (
        <YapilmadiAdimi key={guncel.anahtar} olay={guncel} ogrenci={ogrenci} setAdim={setAdim} onKapat={onKapat} geriDon={baslangicAdimi === 'ana' ? () => setAdim('ana') : undefined} />
      )}
      {adim === 'ertele' && <ErteleAdimi olay={guncel} ogrenci={ogrenci} onKapat={onKapat} geri={() => setAdim('yapilmadi')} />}
      {adim === 'not' && <NotAdimi olay={guncel} ogrenci={ogrenci} geri={() => setAdim('ana')} />}
    </Pencere>
  );
}

function AnaAdim({ olay, ogrenci, setAdim, onKapat }: { olay: DersOlayi; ogrenci: Ogrenci; setAdim: (a: Adim) => void; onKapat: () => void }) {
  const ogretmen = useDepo((s) => s.veri.ayarlar.ogretmenAdi);
  const iptal = iptalMi(olay);
  const telefon = ogrenci.veliTelefon || ogrenci.telefon;
  const ucret = olay.tur === 'ders' ? dersUcreti(ogrenci, olay.sureDk, olay.tarih) : 0;

  const durumYap = (durum: DersDurumu, aciklama: string) => {
    islemler.dersKaydet(olay, { durum, ucretli: undefined, telafi: undefined }, aciklama);
  };

  return (
    <div className="dugme-yigini">
      <p style={{ fontSize: '1.125rem' }}>
        <strong>{uzunTarih(olay.tarih)}</strong>
        <br />
        Saat {olay.saat}–{bitisSaati(olay.saat, olay.sureDk)} ({sureYazi(olay.sureDk)})
        {olay.tur === 'kocluk' && ' · Koçluk görüşmesi'}
        {ucret > 0 && (
          <>
            <br />
            <span className="ipucu">Ders ücreti: {tl(ucret)}</span>
          </>
        )}
      </p>
      <div>
        <DurumRozeti olay={olay} />
      </div>

      {olay.durum === 'planli' && (
        <>
          <button type="button" className="dugme dugme--basari dugme--tam" onClick={() => { durumYap('yapildi', `${ogrenci.ad}: ders yapıldı`); onKapat(); }}>
            <Check aria-hidden /> Ders yapıldı
          </button>
          <button type="button" className="dugme dugme--tehlike-cizgi dugme--tam" onClick={() => setAdim('yapilmadi')}>
            <X aria-hidden /> Ders yapılmadı / ertelendi
          </button>
        </>
      )}

      {olay.durum === 'yapildi' && (
        <button type="button" className="dugme dugme--tehlike-cizgi dugme--tam" onClick={() => setAdim('yapilmadi')}>
          <X aria-hidden /> Aslında yapılmadı
        </button>
      )}

      {iptal && (
        <button
          type="button"
          className="dugme dugme--ikincil dugme--tam"
          onClick={async () => {
            if (olay.durum === 'ertelendi' && olay.kayit?.telafiDersId) {
              const evet = await onayIste({
                baslik: 'Ders eski haline dönsün mü?',
                metin: 'Bu ders için eklenen yeni tarihli ders silinecek ve bu ders yapıldı sayılacak.',
                evet: 'Evet, yapıldı say',
              });
              if (!evet) return;
              islemler.ekDersSil(olay.kayit.telafiDersId);
            }
            durumYap('yapildi', `${ogrenci.ad}: ders yapıldı olarak düzeltildi`);
          }}
        >
          <RotateCcw aria-hidden /> Yapıldı olarak düzelt
        </button>
      )}

      <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => setAdim('not')}>
        {olay.kayit?.konu || olay.kayit?.odev ? 'Konu ve ödevi düzenle' : 'Konu ve ödev yaz'}
      </button>

      {(olay.kayit?.konu || olay.kayit?.odev || olay.kayit?.not) && (
        <div className="not-kutusu">
          {olay.kayit?.konu && <div><strong>Konu:</strong> {olay.kayit.konu}</div>}
          {olay.kayit?.odev && <div><strong>Ödev:</strong> {olay.kayit.odev}</div>}
          {olay.kayit?.not && <div><strong>Not:</strong> {olay.kayit.not}</div>}
        </div>
      )}

      {telefon && olay.durum === 'yapildi' && (
        <button
          type="button"
          className="dugme dugme--whatsapp dugme--tam"
          onClick={() => {
            const link = whatsappLinki(telefon, dersSonrasiMesaji({ ogrenci, ogretmen, konu: olay.kayit?.konu, odev: olay.kayit?.odev }));
            if (link) whatsappAc(link);
          }}
        >
          <MessageCircle aria-hidden /> Veliye ders bilgisini gönder
        </button>
      )}

      {telefon && olay.durum === 'planli' && (
        <button
          type="button"
          className="dugme dugme--whatsapp dugme--tam"
          onClick={() => {
            const link = whatsappLinki(telefon, dersIptalMesaji({ ogrenci, ogretmen, tarih: olay.tarih, saat: olay.saat, telafiVar: true }));
            if (link) whatsappAc(link);
          }}
        >
          <MessageCircle aria-hidden /> "Dersi yapamayacağız" mesajı yaz
        </button>
      )}

      {olay.kayit?.ekDers && (
        <button
          type="button"
          className="dugme dugme--tehlike-cizgi dugme--tam"
          onClick={async () => {
            const evet = await onayIste({
              baslik: 'Bu ek ders silinsin mi?',
              metin: `${uzunTarih(olay.tarih)} saat ${olay.saat} dersi takvimden kaldırılacak.`,
              evet: 'Evet, sil',
              tehlikeli: true,
            });
            if (evet && olay.kayit) {
              islemler.ekDersSil(olay.kayit.id);
              onKapat();
            }
          }}
        >
          <Trash2 aria-hidden /> Bu ek dersi sil
        </button>
      )}
    </div>
  );
}

function YapilmadiAdimi({ olay, ogrenci, setAdim, onKapat, geriDon }: { olay: DersOlayi; ogrenci: Ogrenci; setAdim: (a: Adim) => void; onKapat: () => void; geriDon?: () => void }) {
  // Önce sebep sorulur, sonra tek dokunuşla sonuç seçilir (kutucuk işaretleme yok)
  const [sebep, setSebep] = useState<'ogrenci_iptal' | 'ogretmen_iptal' | null>(null);
  const kaydet = (durum: 'ogrenci_iptal' | 'ogretmen_iptal', telafi: boolean, ucretli = false) => {
    islemler.dersKaydet(
      olay,
      { durum, ucretli: ucretli || undefined, telafi: telafi ? 'gerekli' : 'gerek_yok' },
      durum === 'ogrenci_iptal' ? `${ogrenci.ad}: öğrenci gelemedi` : `${ogrenci.ad}: ders iptal edildi`,
    );
    onKapat();
  };

  if (!sebep) {
    return (
      <div className="dugme-yigini">
        <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => setAdim('ertele')}>
          <CalendarClock aria-hidden /> Başka bir güne aldık
        </button>
        <button type="button" className="dugme dugme--tehlike-cizgi dugme--tam" onClick={() => setSebep('ogrenci_iptal')}>
          Öğrenci gelemedi / iptal etti
        </button>
        <button type="button" className="dugme dugme--tehlike-cizgi dugme--tam" onClick={() => setSebep('ogretmen_iptal')}>
          Ben iptal ettim
        </button>
        {geriDon && (
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={geriDon}>
            Geri dön
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="dugme-yigini">
      <p style={{ fontWeight: 700, fontSize: '1.1875rem' }}>
        {sebep === 'ogrenci_iptal' ? 'Öğrenci gelemedi.' : 'Dersi siz iptal ettiniz.'} Telafi dersi yapacak mısınız?
      </p>
      <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => kaydet(sebep, true)}>
        <RotateCcw aria-hidden /> Evet, telafi yapacağız
      </button>
      <p className="ipucu" style={{ marginTop: '-0.375rem' }}>"Telafi bekleyenler" listesinde size hatırlatırım.</p>
      <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => kaydet(sebep, false)}>
        Hayır, telafi yok
      </button>
      {sebep === 'ogrenci_iptal' && olay.tur === 'ders' && (
        <>
          <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => kaydet(sebep, false, true)}>
            Telafi yok, ücreti yine alınsın
          </button>
          <p className="ipucu" style={{ marginTop: '-0.375rem' }}>Son dakika iptallerinde: bu dersin ücreti borca eklenir.</p>
        </>
      )}
      <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setSebep(null)}>
        Geri dön
      </button>
    </div>
  );
}

function ErteleAdimi({ olay, ogrenci, onKapat, geri }: { olay: DersOlayi; ogrenci: Ogrenci; onKapat: () => void; geri: () => void }) {
  const veri = useDepo((s) => s.veri);
  const ogretmen = veri.ayarlar.ogretmenAdi;
  const varsayilan = olay.tarih >= bugun() ? gunEkle(olay.tarih, 1) : gunEkle(bugun(), 1);
  const [tarih, setTarih] = useState(varsayilan);
  const [saat, setSaat] = useState(olay.saat);
  const [kaydedildi, setKaydedildi] = useState(false);
  const cakisma = gunCakismasi(veri, tarih, saat, olay.sureDk, bugun(), olay.anahtar);
  const telefon = ogrenci.veliTelefon || ogrenci.telefon;

  if (kaydedildi) {
    return (
      <div className="dugme-yigini">
        <div className="uyari uyari--yesil" role="status">
          <Check aria-hidden />
          <span>
            <span className="uyari__baslik">Ders {uzunTarih(tarih)} saat {saat} olarak kaydedildi.</span>
            Eski tarihteki ders "ertelendi" olarak işaretlendi.
          </span>
        </div>
        {telefon && (
          <button
            type="button"
            className="dugme dugme--whatsapp dugme--tam"
            onClick={() => {
              const link = whatsappLinki(
                telefon,
                dersDegisikligiMesaji({ ogrenci, ogretmen, eskiTarih: olay.tarih, eskiSaat: olay.saat, yeniTarih: tarih, yeniSaat: saat }),
              );
              if (link) whatsappAc(link);
            }}
          >
            <MessageCircle aria-hidden /> Veliye yeni saati bildir
          </button>
        )}
        <button type="button" className="dugme dugme--ana dugme--tam" onClick={onKapat}>
          Tamam
        </button>
      </div>
    );
  }

  return (
    <div className="form" style={{ marginTop: 0 }}>
      <TarihAlani etiket="Yeni gün" deger={tarih} onDegis={setTarih} hizli="gelecek" />
      <SaatSecici etiket="Yeni saat" deger={saat} onDegis={setSaat} />
      {cakisma.length > 0 && (
        <div className="uyari uyari--sari" role="alert">
          <CalendarClock aria-hidden />
          <span>
            <span className="uyari__baslik">Bu saatte başka ders var</span>
            {cakisma.map((c) => `${veri.ogrenciler.find((o) => o.id === c.ogrenciId)?.ad ?? ''} (${c.saat})`).join(', ')}. Yine de kaydedebilirsiniz.
          </span>
        </div>
      )}
      <div className="dugme-yigini">
        <button
          type="button"
          className="dugme dugme--ana dugme--tam"
          onClick={() => {
            islemler.dersErtele(olay, tarih, saat);
            setKaydedildi(true);
          }}
        >
          <Check aria-hidden /> {uzunTarih(tarih)} {saat} olarak kaydet
        </button>
        <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={geri}>
          Geri dön
        </button>
      </div>
    </div>
  );
}

function NotAdimi({ olay, ogrenci, geri }: { olay: DersOlayi; ogrenci: Ogrenci; geri: () => void }) {
  const [konu, setKonu] = useState(olay.kayit?.konu ?? '');
  const [odev, setOdev] = useState(olay.kayit?.odev ?? '');
  const [not, setNot] = useState(olay.kayit?.not ?? '');
  return (
    <div className="form" style={{ marginTop: 0 }}>
      <MetinAlani etiket="İşlenen konu" deger={konu} onDegis={setKonu} yerTutucu="ör. Türev: zincir kuralı" />
      <MetinAlani etiket="Verilen ödev" deger={odev} onDegis={setOdev} yerTutucu="ör. Kitap s. 112-118" />
      <MetinAlani etiket="Kendinize not (isteğe bağlı)" deger={not} onDegis={setNot} cokSatir />
      <p className="ipucu">İpucu: Yazmak yerine klavyedeki mikrofon simgesine dokunup konuşabilirsiniz.</p>
      <div className="dugme-yigini">
        <button
          type="button"
          className="dugme dugme--ana dugme--tam"
          onClick={() => {
            islemler.dersKaydet(
              olay,
              { konu: konu.trim() || undefined, odev: odev.trim() || undefined, not: not.trim() || undefined },
              `${ogrenci.ad}: not kaydedildi`,
            );
            geri();
          }}
        >
          <Check aria-hidden /> Kaydet
        </button>
        <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={geri}>
          Vazgeç
        </button>
      </div>
    </div>
  );
}
