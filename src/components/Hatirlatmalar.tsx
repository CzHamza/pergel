import { useState } from 'react';
import { BellRing, Check, Clock, Settings, TriangleAlert } from 'lucide-react';
import { Secimler } from './Alanlar';
import { DersPenceresi } from './DersPenceresi';
import { onayIste } from './Onay';
import { hatirlatmaAyari, type HatirlatmaAyari } from '../domain/hatirlatma';
import { ornekMi } from '../domain/ogrenci';
import type { Veri } from '../domain/types';
import { ANDROID, yerel } from '../lib/yerel';
import { islemler, useDepo } from '../store/depo';
import { useHatirlatmaDurumu } from '../store/hatirlatmaDurumu';

/** "Tam vaktinde gelsin" adımını kullanıcı geçtiyse Bugün sayfasında bir daha sorulmaz (Ayarlar'da durur) */
const KESIN_GECILDI = 'pergel:kesin-izin-gecildi';

const sureAdi = (dk: number) => (dk === 60 ? '1 saat' : `${dk} dakika`);

function ayarYaz(p: Partial<HatirlatmaAyari>, aciklama: string) {
  islemler.ayarlariGuncelle({ hatirlatma: { ...hatirlatmaAyari(useDepo.getState().veri), ...p } }, aciklama);
}

/** Tam zamanlı alarm izni için ne yapılacağını anlatır, ayar sayfasını açar */
async function kesinIzniAl() {
  const y = await yerel();
  const evet = await onayIste({
    baslik: 'Son bir adım',
    metin: 'Hatırlatmalar tam vaktinde gelsin diye telefonun bir izni daha gerekiyor. Açılacak sayfadaki düğmeyi açın, sonra telefonun geri tuşuyla buraya dönün.',
    evet: 'Ayarı aç',
    hayir: 'Şimdi değil',
  });
  if (!evet) {
    localStorage.setItem(KESIN_GECILDI, '1');
    return;
  }
  if (await y.kesinIzinIste()) useDepo.getState().bildir('Hatırlatmalar açık. Her dersten önce haber vereceğim.', 'basari');
}

/** İzinleri sırayla ister: önce bildirim, sonra tam zamanlı alarm */
async function izinleriAl() {
  const y = await yerel();
  if (!(await y.izinIste())) {
    const evet = await onayIste({
      baslik: 'Bildirim izni kapalı',
      metin: 'Telefon, Pergel\'in bildirim göndermesine izin vermiyor. Açılacak sayfada bildirimlere izin verin, sonra telefonun geri tuşuyla buraya dönün.',
      evet: 'Ayarı aç',
      hayir: 'Şimdi değil',
    });
    if (evet) await y.ayarAc('bildirim');
    return;
  }
  if (!useHatirlatmaDurumu.getState().kesin) return kesinIzniAl();
  useDepo.getState().bildir('Hatırlatmalar açık. Her dersten önce haber vereceğim.', 'basari');
}

const dersiVar = (v: Veri) => {
  const calisilan = new Set(v.ogrenciler.filter((o) => !o.ayrilisTarihi && !ornekMi(o.id)).map((o) => o.id));
  return v.program.some((s) => calisilan.has(s.ogrenciId)) || v.dersler.some((d) => d.ekDers && calisilan.has(d.ogrenciId));
};

/** Bugün sayfası: hatırlatmalar için eksik bir izin varsa tek kart gösterir */
export function HatirlatmaKarti() {
  const veri = useDepo((s) => s.veri);
  const d = useHatirlatmaDurumu();
  const [, yenile] = useState(0);
  const ayar = hatirlatmaAyari(veri);
  if (!ANDROID || !d.hazir || !ayar.acik || !dersiVar(veri)) return null;

  if (!d.izin) {
    return (
      <section className="uyari uyari--mavi" aria-label="Ders hatırlatmaları">
        <BellRing aria-hidden />
        <div style={{ flex: 1 }}>
          <span className="uyari__baslik">Derslerden önce haber vereyim mi?</span>
          Her dersten {sureAdi(ayar.dakika)} önce telefonunuza bildirim gelir. Süreyi Ayarlar'dan değiştirebilirsiniz.
          <div className="dugme-yigini" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => void izinleriAl()}>
              <Check aria-hidden /> Evet, haber ver
            </button>
            <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => ayarYaz({ acik: false }, 'Hatırlatmalar kapatıldı')}>
              İstemiyorum
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!d.kesin && !localStorage.getItem(KESIN_GECILDI)) {
    return (
      <button type="button" className="uyari uyari--sari" onClick={() => void kesinIzniAl().then(() => yenile((x) => x + 1))}>
        <Clock aria-hidden />
        <span>
          <span className="uyari__baslik">Hatırlatmalar gecikebilir</span>
          Tam vaktinde gelmesi için bir izin daha gerekiyor. Dokunun, birlikte açalım.
        </span>
      </button>
    );
  }

  if (d.kisitli) {
    return (
      <button type="button" className="uyari uyari--sari" onClick={() => void yerel().then((y) => y.ayarAc('uygulama'))}>
        <TriangleAlert aria-hidden />
        <span>
          <span className="uyari__baslik">Telefon hatırlatmaları engelliyor</span>
          Dokunun; açılan sayfada Pil bölümüne girip "Kısıtlanmamış" seçeneğini seçin.
        </span>
      </button>
    );
  }
  return null;
}

/** Ayarlar sayfasındaki "Ders hatırlatmaları" bölümü */
export function HatirlatmaAyarlari() {
  const ayar = hatirlatmaAyari(useDepo((s) => s.veri));
  const d = useHatirlatmaDurumu();
  const [sorunAcik, setSorunAcik] = useState(false);
  if (!ANDROID) return null;

  const deneme = async () => {
    await (await yerel()).denemeBildirimi();
    useDepo.getState().bildir('Birkaç saniye içinde bir deneme bildirimi gelecek.');
  };

  return (
    <section className="bolum" aria-labelledby="hatirlatma-baslik">
      <h2 id="hatirlatma-baslik" style={{ marginBottom: '0.75rem' }}>Ders hatırlatmaları</h2>
      <Secimler
        etiket="Derslerden önce bildirim gelsin mi?"
        secenekler={[
          { deger: 'evet', etiket: 'Gelsin' },
          { deger: 'hayir', etiket: 'Gelmesin' },
        ]}
        deger={ayar.acik ? 'evet' : 'hayir'}
        onDegis={(v) => {
          const acik = v === 'evet';
          if (acik === ayar.acik) return;
          ayarYaz({ acik }, acik ? 'Hatırlatmalar açıldı' : 'Hatırlatmalar kapatıldı');
          if (acik && d.hazir && !(d.izin && d.kesin)) void izinleriAl();
        }}
        sutun="ikili"
      />

      {ayar.acik && (
        <>
          {d.hazir && !d.izin && (
            <div className="uyari uyari--sari">
              <TriangleAlert aria-hidden />
              <div style={{ flex: 1 }}>
                <span className="uyari__baslik">Bildirim izni kapalı</span>
                İzin verilene kadar hatırlatma gelmez.
                <button type="button" className="dugme dugme--ana dugme--tam" style={{ marginTop: '0.625rem' }} onClick={() => void izinleriAl()}>
                  İzin ver
                </button>
              </div>
            </div>
          )}
          {d.izin && !d.kesin && (
            <div className="uyari uyari--sari">
              <Clock aria-hidden />
              <div style={{ flex: 1 }}>
                <span className="uyari__baslik">Hatırlatmalar gecikebilir</span>
                Tam vaktinde gelmesi için bir izin daha gerekiyor.
                <button type="button" className="dugme dugme--ana dugme--tam" style={{ marginTop: '0.625rem' }} onClick={() => void kesinIzniAl()}>
                  İzin ver
                </button>
              </div>
            </div>
          )}
          {d.hata && (
            <div className="uyari uyari--kirmizi" role="alert">
              <TriangleAlert aria-hidden />
              <span>
                <span className="uyari__baslik">Hatırlatmalar kurulamadı</span>
                Uygulamayı kapatıp yeniden açın.
              </span>
            </div>
          )}
          <div style={{ marginTop: '1rem' }}>
            <Secimler<number>
              etiket="Dersten ne kadar önce?"
              secenekler={[15, 30, 45, 60].map((dk) => ({ deger: dk, etiket: sureAdi(dk) }))}
              deger={ayar.dakika}
              onDegis={(dakika) => ayarYaz({ dakika }, `Hatırlatma dersten ${sureAdi(dakika)} önce gelecek`)}
              sutun="ikili"
            />
          </div>
          <div style={{ marginTop: '1rem' }}>
            <Secimler
              etiket={'Ders bitince "Ders yapıldı mı?" diye sorulsun mu?'}
              secenekler={[
                { deger: 'evet', etiket: 'Sorulsun' },
                { deger: 'hayir', etiket: 'Sorulmasın' },
              ]}
              deger={ayar.dersSonu ? 'evet' : 'hayir'}
              onDegis={(v) => ayarYaz({ dersSonu: v === 'evet' }, 'Ayar kaydedildi')}
              sutun="ikili"
            />
          </div>
          <button type="button" className="dugme dugme--sade dugme--tam" style={{ marginTop: '0.75rem' }} aria-expanded={sorunAcik} onClick={() => setSorunAcik(!sorunAcik)}>
            {sorunAcik ? 'Açıklamayı gizle' : 'Hatırlatma gelmiyor mu?'}
          </button>
          {sorunAcik && (
            <div className="kutu" style={{ marginTop: '0.5rem' }}>
              <p>Önce deneme bildirimi gönderin. O geliyor ama ders hatırlatmaları gelmiyorsa telefon, pili korumak için Pergel'i durduruyor olabilir.</p>
              <p style={{ marginTop: '0.5rem' }}>
                <strong>Telefon ayarını aç</strong>'a dokunun, açılan sayfada <strong>Pil</strong> bölümüne girip <strong>Kısıtlanmamış</strong> seçeneğini seçin.
              </p>
              <div className="dugme-yigini" style={{ marginTop: '0.75rem' }}>
                {d.izin && (
                  <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => void deneme()}>
                    <BellRing aria-hidden /> Deneme bildirimi gönder
                  </button>
                )}
                <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => void yerel().then((y) => y.ayarAc('uygulama'))}>
                  <Settings aria-hidden /> Telefon ayarını aç
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

/** "Ders yapıldı mı?" bildirimine dokununca o dersin penceresi hangi sayfada olunursa olunsun açılır */
export function BildirimdenDers() {
  const ders = useHatirlatmaDurumu((s) => s.acilacakDers);
  return <DersPenceresi olay={ders?.olay ?? null} baslangicAdimi={ders?.adim ?? 'ana'} onKapat={() => useHatirlatmaDurumu.setState({ acilacakDers: null })} />;
}
