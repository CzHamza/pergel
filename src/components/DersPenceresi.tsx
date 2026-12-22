import { useEffect, useRef, useState } from 'react';
import { CalendarClock, Check, ListChecks, MessageCircle, RotateCcw, Trash2, X } from 'lucide-react';
import { Pencere } from './Pencere';
import { MetinAlani, SaatSecici, Secimler, TarihAlani } from './Alanlar';
import { GecenDers, OdevRozeti } from './GecenDers';
import { acilacakListe, KonuSecici } from './KonuSecici';
import { onayIste } from './Onay';
import { islemler, useDepo } from '../store/depo';
import type { DersOlayi } from '../domain/program';
import { gunCakismasi, gununDersleri, iptalMi } from '../domain/program';
import type { Ogrenci } from '../domain/types';
import { iletisim } from '../domain/ogrenci';
import { konuYazi, oncekiNotluDers } from '../domain/dersNotu';
import { konuAdi, ogrenciListeleri } from '../domain/konular';
import { useGeriTusu } from '../lib/rota';
import { bitisSaati, bugun, gunEkle, sureYazi, uzunTarih } from '../lib/tarih';
import { whatsappLinki } from '../lib/telefon';
import { whatsappAc } from '../lib/paylas';
import { dersDegisikligiMesaji, dersHatirlatmaMesaji, dersIptalMesaji, dersSonrasiMesaji } from '../domain/mesajlar';
import { DurumRozeti } from './DurumRozeti';
import { dersUcreti } from '../domain/hesap';
import { tl } from '../lib/para';

type Adim = 'ana' | 'yapilmadi' | 'ertele' | 'not' | 'iptalBitti';

/**
 * Bir derse dokununca açılan pencere: yapıldı / yapılmadı, iptal etme, başka güne alma,
 * konu-ödev notu ve veliye WhatsApp mesajı.
 */
export function DersPenceresi({ olay, onKapat, baslangicAdimi = 'ana' }: { olay: DersOlayi | null; onKapat: () => void; baslangicAdimi?: Adim }) {
  const veri = useDepo((s) => s.veri);
  const [adim, setAdim] = useState<Adim>(baslangicAdimi);
  useEffect(() => {
    if (olay) setAdim(baslangicAdimi);
  }, [olay?.anahtar, baslangicAdimi]); // eslint-disable-line react-hooks/exhaustive-deps

  const ogrenci = olay ? veri.ogrenciler.find((o) => o.id === olay.ogrenciId) : undefined;
  // Pencere açıkken yapılan değişiklikler (not, durum, geri alma) görünsün diye olay güncel veriden tazelenir
  const guncel = olay ? (gununDersleri(veri, olay.tarih, bugun()).find((d) => d.anahtar === olay.anahtar) ?? olay) : null;

  if (!olay || !ogrenci || !guncel) return <Pencere acik={false} onKapat={onKapat} baslik="">{null}</Pencere>;

  const baslik =
    adim === 'yapilmadi' ? (olay.tarih >= bugun() ? 'Ders neden yapılmıyor?' : 'Ders neden yapılmadı?') : adim === 'iptalBitti' ? 'Ders iptal edildi' : adim === 'ertele' ? 'Dersi hangi güne alalım?' : adim === 'not' ? 'Konu ve ödev' : ogrenci.ad;

  return (
    <Pencere acik={!!olay} onKapat={onKapat} baslik={baslik}>
      {adim === 'ana' && <AnaAdim olay={guncel} ogrenci={ogrenci} setAdim={setAdim} onKapat={onKapat} />}
      {adim === 'yapilmadi' && (
        <YapilmadiAdimi key={guncel.anahtar} olay={guncel} ogrenci={ogrenci} setAdim={setAdim} onKapat={onKapat} geriDon={baslangicAdimi === 'ana' ? () => setAdim('ana') : undefined} />
      )}
      {adim === 'ertele' && <ErteleAdimi olay={guncel} ogrenci={ogrenci} onKapat={onKapat} geri={() => setAdim('yapilmadi')} />}
      {adim === 'iptalBitti' && <IptalBittiAdimi olay={guncel} ogrenci={ogrenci} onKapat={onKapat} />}
      {adim === 'not' && <NotAdimi olay={guncel} ogrenci={ogrenci} geri={() => setAdim('ana')} />}
    </Pencere>
  );
}

function AnaAdim({ olay, ogrenci, setAdim, onKapat }: { olay: DersOlayi; ogrenci: Ogrenci; setAdim: (a: Adim) => void; onKapat: () => void }) {
  const ogretmen = useDepo((s) => s.veri.ayarlar.ogretmenAdi);
  const iptal = iptalMi(olay);
  const bugunT = bugun();
  // Zamanı gelmemiş iptal, "yapıldı" değil yeniden "planlı" olur (tatil günündeki ders ancak yapıldıysa sayılır)
  const geriGetir = iptal && olay.tarih >= bugunT && olay.durum !== 'tatil';
  const konu = konuYazi(olay.kayit);
  const kisi = iletisim(ogrenci);
  const gonder = (mesaj: string) => {
    const link = kisi && whatsappLinki(kisi.telefon, mesaj);
    if (link) whatsappAc(link);
  };
  const telafiDersi = useDepo((s) => s.veri.dersler.find((d) => d.id === olay.kayit?.telafiDersId));
  const ucret = olay.tur === 'ders' ? dersUcreti(ogrenci, olay.sureDk, olay.tarih) : 0;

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

      {!iptal && <GecenDers olay={olay} ogrenci={ogrenci} />}

      {olay.durum === 'planli' && (
        <>
          {olay.tarih <= bugunT && (
            <button type="button" className="dugme dugme--basari dugme--tam" onClick={() => { islemler.dersKaydet(olay, { durum: 'yapildi' }, `${ogrenci.ad}: ders yapıldı`); onKapat(); }}>
              <Check aria-hidden /> Ders yapıldı
            </button>
          )}
          <button type="button" className="dugme dugme--tehlike-cizgi dugme--tam" onClick={() => setAdim('yapilmadi')}>
            <X aria-hidden /> {olay.tarih >= bugunT ? 'Dersi iptal et / ertele' : 'Ders yapılmadı / ertelendi'}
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
            if (telafiDersi) {
              const evet = await onayIste({
                baslik: 'Ders eski haline dönsün mü?',
                metin: `Bu dersin yerine ${uzunTarih(telafiDersi.tarih)} saat ${telafiDersi.saat} için eklenen ders takvimden silinecek ve bu ders ${geriGetir ? 'yeniden programa girecek' : 'yapıldı sayılacak'}.`,
                evet: geriGetir ? 'Evet, geri getir' : 'Evet, yapıldı say',
              });
              if (!evet) return;
            }
            if (geriGetir) islemler.iptaliKaldir(olay, 'planli', `${ogrenci.ad}: ders yeniden programda`);
            else islemler.iptaliKaldir(olay, 'yapildi', `${ogrenci.ad}: ders yapıldı olarak düzeltildi`);
          }}
        >
          <RotateCcw aria-hidden /> {geriGetir ? 'İptali kaldır, ders yapılacak' : 'Yapıldı olarak düzelt'}
        </button>
      )}

      {iptal && !telafiDersi && (
        <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setAdim('yapilmadi')}>
          <CalendarClock aria-hidden /> {olay.durum === 'tatil' ? 'Başka güne al ya da iptal et' : 'Nedenini ya da telafiyi değiştir'}
        </button>
      )}

      {telafiDersi && (
        <p className="ipucu">
          Yerine: {uzunTarih(telafiDersi.tarih)} saat {telafiDersi.saat}
        </p>
      )}

      <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => setAdim('not')}>
        {konu || olay.kayit?.odev || olay.kayit?.not ? 'Konu ve ödevi düzenle' : 'Konu ve ödev yaz'}
      </button>

      {(konu || olay.kayit?.odev || olay.kayit?.not) && (
        <div className="not-kutusu">
          {konu && <div><strong>Konu:</strong> {konu}</div>}
          {olay.kayit?.odev && <div><strong>Ödev:</strong> {olay.kayit.odev}</div>}
          {olay.kayit?.odev && olay.kayit.odevDurumu && <div><OdevRozeti durum={olay.kayit.odevDurumu} /></div>}
          {olay.kayit?.not && <div><strong>Not:</strong> {olay.kayit.not}</div>}
        </div>
      )}

      {kisi && olay.durum === 'yapildi' && (
        <button
          type="button"
          className="dugme dugme--whatsapp dugme--tam"
          onClick={() => gonder(dersSonrasiMesaji({ ogrenci, ogretmen, tarih: olay.tarih, tur: olay.tur, konu, odev: olay.kayit?.odev }))}
        >
          <MessageCircle aria-hidden /> {kisi.kimeYazi} ders bilgisini gönder
        </button>
      )}

      {kisi && olay.durum === 'planli' && olay.tarih >= bugunT && (
        <button
          type="button"
          className="dugme dugme--whatsapp dugme--tam"
          onClick={() => gonder(dersHatirlatmaMesaji({ ogrenci, ogretmen, tarih: olay.tarih, saat: olay.saat }))}
        >
          <MessageCircle aria-hidden /> {kisi.kimeYazi} dersi hatırlat
        </button>
      )}

      {olay.durum === 'ogretmen_iptal' && olay.tarih >= bugunT && <IptalMesajiDugmesi olay={olay} ogrenci={ogrenci} />}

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

/** Öğretmenin iptal ettiği dersi veliye (yoksa öğrenciye) haber verir */
function IptalMesajiDugmesi({ olay, ogrenci }: { olay: DersOlayi; ogrenci: Ogrenci }) {
  const ogretmen = useDepo((s) => s.veri.ayarlar.ogretmenAdi);
  const kisi = iletisim(ogrenci);
  if (!kisi) return null;
  return (
    <button
      type="button"
      className="dugme dugme--whatsapp dugme--tam"
      onClick={() => {
        const link = whatsappLinki(
          kisi.telefon,
          dersIptalMesaji({ ogrenci, ogretmen, tarih: olay.tarih, saat: olay.saat, telafiVar: olay.kayit?.telafi === 'gerekli' }),
        );
        if (link) whatsappAc(link);
      }}
    >
      <MessageCircle aria-hidden /> {kisi.kimeYazi} iptali haber ver
    </button>
  );
}

/** Öğretmen dersi önceden iptal edince: ne olduğu yazar, veliye haber vermeyi önerir */
function IptalBittiAdimi({ olay, ogrenci, onKapat }: { olay: DersOlayi; ogrenci: Ogrenci; onKapat: () => void }) {
  return (
    <div className="dugme-yigini">
      <div className="uyari uyari--yesil" role="status">
        <Check aria-hidden />
        <span>
          <span className="uyari__baslik">
            {ogrenci.ad}, {uzunTarih(olay.tarih)} saat {olay.saat}
          </span>
          {olay.kayit?.telafi === 'gerekli' ? 'Telafi bekleyenler listesine eklendi.' : 'Telafi yapılmayacak.'} Sonraki haftaların dersleri aynen devam eder.
        </span>
      </div>
      <IptalMesajiDugmesi olay={olay} ogrenci={ogrenci} />
      <button type="button" className="dugme dugme--ana dugme--tam" onClick={onKapat}>
        Tamam
      </button>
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
    // Ders henüz olmadıysa velinin haberi olmayabilir: mesaj göndermeyi öner
    if (durum === 'ogretmen_iptal' && olay.tarih >= bugun() && iletisim(ogrenci)) setAdim('iptalBitti');
    else onKapat();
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
  const kisi = iletisim(ogrenci);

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
        {kisi && (
          <button
            type="button"
            className="dugme dugme--whatsapp dugme--tam"
            onClick={() => {
              const link = whatsappLinki(
                kisi.telefon,
                dersDegisikligiMesaji({ ogrenci, ogretmen, eskiTarih: olay.tarih, eskiSaat: olay.saat, yeniTarih: tarih, yeniSaat: saat }),
              );
              if (link) whatsappAc(link);
            }}
          >
            <MessageCircle aria-hidden /> {kisi.kimeYazi} yeni saati bildir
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
  const veri = useDepo((s) => s.veri);
  const durumlar = veri.konuDurumlari[ogrenci.id] ?? {};
  const [konular, setKonular] = useState(() => (olay.kayit?.konular ?? []).map((anahtar) => ({ anahtar, bitti: durumlar[anahtar] === 'tamam' })));
  const [konu, setKonu] = useState(olay.kayit?.konu ?? '');
  const [odev, setOdev] = useState(olay.kayit?.odev ?? '');
  const [not, setNot] = useState(olay.kayit?.not ?? '');
  const [secici, setSecici] = useState(false);
  // Konu seçerken telefonun geri tuşu yazılanları silmesin, bu forma dönsün
  useGeriTusu(secici, () => setSecici(false));
  // Uzun konu listesiyle form arasında geçince pencere en üstten başlasın
  const ust = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ust.current?.closest('.pencere__ic')?.scrollTo?.(0, 0);
  }, [secici]);

  if (secici) {
    const listeler = ogrenciListeleri(ogrenci);
    const sonKonular = konular.length ? konular.map((k) => k.anahtar) : oncekiNotluDers(veri, olay, bugun())?.konular;
    return (
      <div ref={ust}>
        <KonuSecici
          ogrenciId={ogrenci.id}
          listeler={listeler}
          ilkListe={acilacakListe(listeler, sonKonular)}
          secili={konular.map((k) => k.anahtar)}
          onDegis={(v) => setKonular(v.map((anahtar) => konular.find((k) => k.anahtar === anahtar) ?? { anahtar, bitti: durumlar[anahtar] === 'tamam' }))}
          onBitti={() => setSecici(false)}
        />
      </div>
    );
  }

  return (
    <div ref={ust} className="form" style={{ marginTop: 0 }}>
      {olay.tur === 'ders' && (
        <div className="alan">
          <span className="alan__etiket">İşlenen konu</span>
          {konular.map((k) => (
            <div key={k.anahtar} className="secilen-konu">
              <Secimler
                etiket={konuAdi(k.anahtar)}
                secenekler={[
                  { deger: 'suruyor', etiket: 'Sürüyor' },
                  { deger: 'bitti', etiket: 'Bitti' },
                ]}
                deger={k.bitti ? 'bitti' : 'suruyor'}
                onDegis={(v) => setKonular(konular.map((x) => (x.anahtar === k.anahtar ? { ...x, bitti: v === 'bitti' } : x)))}
                sutun="ikili"
              />
            </div>
          ))}
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setSecici(true)}>
            <ListChecks aria-hidden /> {konular.length ? 'Konuları değiştir' : 'Listeden konu seç'}
          </button>
        </div>
      )}
      <MetinAlani
        etiket={olay.tur === 'ders' ? 'Konu ayrıntısı (isteğe bağlı)' : 'İşlenen konu'}
        deger={konu}
        onDegis={setKonu}
        yerTutucu={olay.tur === 'ders' ? 'ör. zincir kuralı' : 'ör. haftalık plan'}
      />
      <MetinAlani etiket="Verilen ödev" ipucu="Sonraki derste size hatırlatılır" deger={odev} onDegis={setOdev} yerTutucu="ör. Kitap s. 112-118" />
      <MetinAlani etiket="Kendinize not (isteğe bağlı)" ipucu="Veliye gönderilmez" deger={not} onDegis={setNot} cokSatir />
      <p className="ipucu">İpucu: Yazmak yerine klavyedeki mikrofon simgesine dokunup konuşabilirsiniz.</p>
      <div className="dugme-yigini">
        <button
          type="button"
          className="dugme dugme--ana dugme--tam"
          onClick={() => {
            islemler.dersNotuKaydet(olay, { konular, konu, odev, not }, `${ogrenci.ad}: not kaydedildi`);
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
