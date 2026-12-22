import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { GunlerSecici, MetinAlani, SaatSecici, Secimler, SureSecici, TarihAlani, TutarAlani, Sayac, tutarHatasi, ilkHatayaGit } from '../components/Alanlar';
import { onayIste } from '../components/Onay';
import { useYardim } from '../components/Yardim';
import { islemler, useDepo } from '../store/depo';
import type { DersTuru, Gun, Ogrenci, SinavAlani, Sinif, Ucret, UcretTipi } from '../domain/types';
import { ayniUcret, koclukGuncellemesi, ucretDegisikligi } from '../domain/donemler';
import { bugun, dakikaya, GUN_ADLARI, sureYazi } from '../lib/tarih';
import { tl, tutarOku, tutarYaz } from '../lib/para';
import { waNumarasi } from '../lib/telefon';
import { geri, git, useGeriTusu } from '../lib/rota';
import { programCakismasi } from '../domain/program';
import { ALAN_ADLARI, netYazi } from '../domain/kocluk';
import { sinifYazi } from '../domain/ogrenci';

export const OGRENCI_RENKLERI = ['#2446A6', '#0F766E', '#9333EA', '#B45309', '#BE185D', '#1D4ED8', '#047857', '#7C2D12', '#4338CA', '#A21CAF', '#0E7490', '#9A3412'];

interface YeniSaat {
  gun: Gun;
  saat: string;
  sureDk: number;
  tur: DersTuru;
}

const saateGore = (a: YeniSaat, b: YeniSaat) => a.gun - b.gun || a.saat.localeCompare(b.saat);

/** Aynı öğrencinin iki dersi üst üste binmesin: ikisi de ücretlenirdi */
const cakisanSaat = (saatler: YeniSaat[], yeniler: YeniSaat[]) =>
  saatler.find((x) =>
    yeniler.some((t) => x.gun === t.gun && dakikaya(x.saat) < dakikaya(t.saat) + t.sureDk && dakikaya(t.saat) < dakikaya(x.saat) + x.sureDk),
  );

const cakismaYazi = (x: YeniSaat) => `Bu öğrenciye ${GUN_ADLARI[x.gun]} ${x.saat} dersini zaten eklediniz`;

interface Form {
  ad: string;
  sinif: Sinif | null;
  okul: string;
  telefon: string;
  veliAdi: string;
  veliTelefon: string;
  ucretTipi: UcretTipi | null;
  ucretTutar: string;
  paketDers: number;
  baslangic: string;
  /** Düzenlemede ücret değiştiyse yeni ücretin başladığı gün */
  ucretGecerlilik: string;
  saatler: YeniSaat[];
  koclukAktif: boolean | null;
  koclukUcret: string;
  koclukAlan: SinavAlani;
  /** Düzenlemede koçluk yeni açılıyorsa başladığı gün */
  koclukBaslangic: string;
  hedef: string;
  hedefTytNet: string;
  hedefAytNet: string;
  notlar: string;
}

function formUcreti(f: Form): Ucret {
  return {
    tip: f.ucretTipi ?? 'saatlik',
    tutar: tutarOku(f.ucretTutar) ?? 0,
    paketDersSayisi: f.ucretTipi === 'paket' ? f.paketDers : undefined,
  };
}

function formdanOgrenci(f: Form, renk: string, mevcut?: Ogrenci): Omit<Ogrenci, 'id' | 'olusturma'> {
  const sayi = (s: string) => (s.trim() ? (tutarOku(s) ?? undefined) : undefined);
  const ucret = formUcreti(f);
  const kocluk = {
    aktif: !!f.koclukAktif,
    aylikUcret: tutarOku(f.koclukUcret) ?? 0,
    baslangic: mevcut ? f.koclukBaslangic : f.baslangic,
    alan: f.koclukAlan,
    hedef: f.hedef.trim() || undefined,
    hedefTytNet: sayi(f.hedefTytNet),
    hedefAytNet: sayi(f.hedefAytNet),
  };
  return {
    ...(mevcut ?? {}),
    ad: f.ad.trim(),
    sinif: f.sinif ?? 'diger',
    okul: f.okul.trim() || undefined,
    telefon: f.telefon.trim() || undefined,
    veliAdi: f.veliAdi.trim() || undefined,
    veliTelefon: f.veliTelefon.trim() || undefined,
    renk,
    // Ücret değiştiyse eski dersler eski ücretle kalır (bkz. domain/donemler.ts)
    ...(mevcut ? ucretDegisikligi({ ...mevcut, baslangic: f.baslangic }, ucret, f.ucretGecerlilik) : { ucret }),
    baslangic: f.baslangic,
    // Koçluk kapatılırsa geçmiş koçluk ücretleri hesapta kalır
    kocluk: mevcut ? koclukGuncellemesi(mevcut.kocluk, kocluk, bugun()) : f.koclukAktif ? kocluk : undefined,
    notlar: f.notlar.trim() || undefined,
  };
}

function telefonHatasi(t: string): string | null {
  if (!t.trim()) return null;
  return waNumarasi(t) ? null : 'Numarayı 0532 123 45 67 gibi yazın';
}

// Koçluk, ders saatlerinden önce sorulur: koçluk görüşmesinin saati de o adımda girilebilsin
const ADIMLAR = ['Ad ve sınıf', 'İletişim', 'Koçluk', 'Ders saatleri', 'Ücret', 'Kontrol'] as const;
const SAATLER_ADIMI = ADIMLAR.indexOf('Ders saatleri');

/** Yeni öğrenci: adım adım. Düzenleme: tek sayfa. */
export function OgrenciFormu({ ogrenciId }: { ogrenciId?: string }) {
  const veri = useDepo((s) => s.veri);
  const mevcut = ogrenciId ? veri.ogrenciler.find((o) => o.id === ogrenciId) : undefined;
  const duzenleme = !!mevcut;
  const yardim = useYardim('yeniOgrenci');

  const ilk: Form = useMemo(
    () => ({
      ad: mevcut?.ad ?? '',
      sinif: mevcut?.sinif ?? null,
      okul: mevcut?.okul ?? '',
      telefon: mevcut?.telefon ?? '',
      veliAdi: mevcut?.veliAdi ?? '',
      veliTelefon: mevcut?.veliTelefon ?? '',
      ucretTipi: mevcut?.ucret.tip ?? null,
      ucretTutar: mevcut ? tutarYaz(mevcut.ucret.tutar) : '',
      paketDers: mevcut?.ucret.paketDersSayisi ?? 4,
      baslangic: mevcut?.baslangic ?? bugun(),
      ucretGecerlilik: bugun(),
      saatler: [],
      koclukAktif: mevcut ? !!mevcut.kocluk?.aktif : null,
      koclukUcret: mevcut?.kocluk?.aylikUcret ? tutarYaz(mevcut.kocluk.aylikUcret) : '',
      koclukAlan: mevcut?.kocluk?.alan ?? 'SAY',
      koclukBaslangic: bugun(),
      hedef: mevcut?.kocluk?.hedef ?? '',
      hedefTytNet: mevcut?.kocluk?.hedefTytNet ? netYazi(mevcut.kocluk.hedefTytNet) : '',
      hedefAytNet: mevcut?.kocluk?.hedefAytNet ? netYazi(mevcut.kocluk.hedefAytNet) : '',
      notlar: mevcut?.notlar ?? '',
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ogrenciId],
  );
  const [f, setF] = useState<Form>(ilk);
  const [adim, setAdim] = useState(0);
  // Ders saatleri adımında seçilip henüz "Bu saati ekle"ye basılmamış saatler (her gün için bir tane)
  const taslakSaatler = useRef<YeniSaat[]>([]);
  const [hatalariGoster, setHatalariGoster] = useState(false);
  const degisti = JSON.stringify(f) !== JSON.stringify(ilk);
  const guncelle = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const ucretDegisti =
    !!mevcut && !!f.ucretTipi && tutarOku(f.ucretTutar) !== null && !ayniUcret(mevcut.ucret, formUcreti(f));

  const hatalar = {
    ad: !f.ad.trim() ? 'Öğrencinin adını yazın' : null,
    sinif: !f.sinif ? 'Sınıfını seçin' : null,
    telefon: telefonHatasi(f.telefon),
    veliTelefon: telefonHatasi(f.veliTelefon),
    ucretTipi: !f.ucretTipi ? 'Ücreti nasıl aldığınızı seçin' : null,
    ucretTutar: tutarHatasi(f.ucretTutar),
    koclukAktif: f.koclukAktif === null ? 'Evet ya da Hayır seçin' : null,
    koclukUcret: f.koclukAktif ? tutarHatasi(f.koclukUcret, false) : null,
  };
  const adimHatalari: (keyof typeof hatalar)[][] = [['ad', 'sinif'], ['telefon', 'veliTelefon'], ['koclukAktif', 'koclukUcret'], [], ['ucretTipi', 'ucretTutar'], []];
  const h = (k: keyof typeof hatalar) => (hatalariGoster ? hatalar[k] : null);

  const vazgec = async () => {
    if (degisti) {
      const evet = await onayIste({
        baslik: 'Yazdıklarınız kaydedilmedi',
        metin: 'Çıkarsanız bu sayfada yazdıklarınız kaybolur.',
        evet: 'Kaydetmeden çık',
        hayir: 'Sayfada kal',
        tehlikeli: true,
      });
      if (!evet) return;
    }
    geri(mevcut ? `/ogrenci/${mevcut.id}` : '/ogrenciler');
  };

  const oncekiAdim = () => {
    setHatalariGoster(false);
    setAdim((a) => Math.max(0, a - 1));
    window.scrollTo({ top: 0 });
  };

  // Telefonun geri tuşu yazılanları silmesin: önceki adıma döner ya da çıkmadan önce sorar
  useGeriTusu(adim > 0 || degisti, () => (adim > 0 ? oncekiAdim() : void vazgec()));

  // Sayfa değişene kadar ikinci dokunuş aynı öğrenciyi yeniden eklemesin
  const kaydedildi = useRef(false);
  const kaydet = () => {
    if (kaydedildi.current) return;
    const tumHatalar = Object.values(hatalar).filter(Boolean);
    if (tumHatalar.length) {
      setHatalariGoster(true);
      ilkHatayaGit();
      return;
    }
    kaydedildi.current = true;
    if (mevcut) {
      islemler.ogrenciGuncelle(mevcut.id, formdanOgrenci(f, mevcut.renk, mevcut), `${f.ad.trim()}: bilgiler kaydedildi`);
      geri(`/ogrenci/${mevcut.id}`);
    } else {
      const kullanilan = new Set(veri.ogrenciler.map((o) => o.renk));
      const renk = OGRENCI_RENKLERI.find((r) => !kullanilan.has(r)) ?? OGRENCI_RENKLERI[veri.ogrenciler.length % OGRENCI_RENKLERI.length];
      const id = islemler.ogrenciEkle(
        formdanOgrenci(f, renk),
        // Koçluktan sonradan vazgeçildiyse koçluk saati ücretsiz ders olarak kalmasın
        f.saatler.map((s) => ({ ...s, tur: f.koclukAktif ? s.tur : 'ders', baslangic: f.baslangic })),
      );
      if (!veri.ayarlar.ilkKurulumTamam) islemler.ayarlariSessizceYaz({ ilkKurulumTamam: true });
      git(`/ogrenci/${id}`, { degistir: true });
    }
  };

  const ileri = () => {
    if (adimHatalari[adim].some((k) => hatalar[k])) {
      setHatalariGoster(true);
      ilkHatayaGit();
      return;
    }
    const t = adim === SAATLER_ADIMI ? taslakSaatler.current : [];
    if (t.length) {
      const cakisan = cakisanSaat(f.saatler, t);
      if (cakisan) return useDepo.getState().bildir(cakismaYazi(cakisan), 'hata');
      // Gün ve saat seçilmiş ama eklenmemişse kaybolmasın: kendiliğinden ekle
      guncelle('saatler', [...f.saatler, ...t].sort(saateGore));
    }
    setHatalariGoster(false);
    taslakSaatler.current = [];
    setAdim((a) => Math.min(ADIMLAR.length - 1, a + 1));
    window.scrollTo({ top: 0 });
  };

  const bolumler = {
    kimlik: (
      <>
        <MetinAlani etiket="Öğrencinin adı soyadı" deger={f.ad} onDegis={(v) => guncelle('ad', v)} hata={h('ad')} otomatikTamamlama="off" zorunlu />
        <Secimler
          etiket="Kaçıncı sınıf?"
          secenekler={[
            { deger: '9', etiket: '9' },
            { deger: '10', etiket: '10' },
            { deger: '11', etiket: '11' },
            { deger: '12', etiket: '12' },
            { deger: 'mezun', etiket: 'Mezun' },
            { deger: 'diger', etiket: 'Diğer' },
          ]}
          deger={f.sinif}
          onDegis={(v) => guncelle('sinif', v as Sinif)}
          sutun="uclu"
          hata={h('sinif')}
        />
        <MetinAlani etiket="Okulu (isteğe bağlı)" deger={f.okul} onDegis={(v) => guncelle('okul', v)} />
      </>
    ),
    iletisim: (
      <>
        <MetinAlani etiket="Velinin adı" ipucu="Mesajlarda böyle hitap ederim. Ör. Ayşe Hanım" deger={f.veliAdi} onDegis={(v) => guncelle('veliAdi', v)} />
        <MetinAlani etiket="Velinin telefonu" ipucu="Ör. 0532 123 45 67" tur="tel" deger={f.veliTelefon} onDegis={(v) => guncelle('veliTelefon', v)} hata={h('veliTelefon')} />
        <MetinAlani etiket="Öğrencinin telefonu (isteğe bağlı)" tur="tel" deger={f.telefon} onDegis={(v) => guncelle('telefon', v)} hata={h('telefon')} />
      </>
    ),
    ucret: (
      <>
        <Secimler
          etiket="Ücreti nasıl alıyorsunuz?"
          secenekler={[
            { deger: 'saatlik', etiket: 'Saatlik', aciklama: 'Her ders, süresine göre hesaplanır' },
            { deger: 'ders_basi', etiket: 'Ders başı', aciklama: 'Her ders için sabit ücret' },
            { deger: 'aylik', etiket: 'Aylık sabit', aciklama: 'Her ay aynı ücret' },
            { deger: 'paket', etiket: 'Paket', aciklama: 'Ör. 4 ders için peşin ücret' },
          ]}
          deger={f.ucretTipi}
          onDegis={(v) => guncelle('ucretTipi', v)}
          sutun="ikili"
          hata={h('ucretTipi')}
        />
        {f.ucretTipi && (
          <TutarAlani
            etiket={
              f.ucretTipi === 'saatlik'
                ? '1 saatlik ders ücreti'
                : f.ucretTipi === 'ders_basi'
                  ? 'Bir dersin ücreti'
                  : f.ucretTipi === 'aylik'
                    ? 'Aylık ücret'
                    : 'Paketin toplam ücreti'
            }
            deger={f.ucretTutar}
            onDegis={(v) => guncelle('ucretTutar', v)}
            hata={h('ucretTutar')}
            ipucu={f.ucretTipi === 'saatlik' ? '1,5 saatlik ders bunun 1,5 katı sayılır' : undefined}
          />
        )}
        {f.ucretTipi === 'paket' && <Sayac etiket="Pakette kaç ders var?" deger={f.paketDers} onDegis={(v) => guncelle('paketDers', v)} enAz={1} enCok={50} />}
        {ucretDegisti && (
          <>
            <TarihAlani etiket="Yeni ücret hangi günden itibaren geçerli?" deger={f.ucretGecerlilik} onDegis={(v) => guncelle('ucretGecerlilik', v)} hizli="gecmis" />
            <p className="ipucu">Bu tarihten önceki dersler ve aylar eski ücretle ({tl(mevcut!.ucret.tutar)}) hesaplanmaya devam eder.</p>
          </>
        )}
        <TarihAlani
          etiket={duzenleme ? 'Derslere hangi gün başladı?' : 'Derslere hangi gün başladı / başlayacak?'}
          deger={f.baslangic}
          onDegis={(v) => guncelle('baslangic', v)}
          hizli="gecmis"
        />
        {duzenleme && <p className="ipucu">Bunu yalnızca yanlış girdiyseniz değiştirin. Haftalık dersler ve ücretler bu günden itibaren sayılır.</p>}
        {f.ucretTipi === 'aylik' && <p className="ipucu">Aylık ücret, her ay bu tarihin gününde borç olarak eklenir.</p>}
      </>
    ),
    kocluk: (
      <>
        <Secimler
          etiket="Bu öğrenciye koçluk da yapıyor musunuz?"
          secenekler={[
            { deger: 'evet', etiket: 'Evet' },
            { deger: 'hayir', etiket: 'Hayır' },
          ]}
          deger={f.koclukAktif === null ? null : f.koclukAktif ? 'evet' : 'hayir'}
          onDegis={(v) => guncelle('koclukAktif', v === 'evet')}
          sutun="ikili"
          hata={h('koclukAktif')}
        />
        {duzenleme && mevcut?.kocluk?.aktif && f.koclukAktif === false && (
          <p className="ipucu">Koçluk bugün itibarıyla kapanır. Bugüne kadarki koçluk ücretleri hesapta kalır, haftalık koçluk saatleri programdan kalkar.</p>
        )}
        {f.koclukAktif && (
          <>
            {duzenleme && !mevcut?.kocluk?.aktif && (
              <TarihAlani etiket="Koçluğa hangi gün başladınız?" deger={f.koclukBaslangic} onDegis={(v) => guncelle('koclukBaslangic', v)} hizli="gecmis" />
            )}
            <Secimler
              etiket="Hangi alanda hazırlanıyor?"
              secenekler={(['SAY', 'EA', 'SOZ', 'DIL', 'TYT'] as SinavAlani[]).map((a) => ({ deger: a, etiket: ALAN_ADLARI[a] }))}
              deger={f.koclukAlan}
              onDegis={(v) => guncelle('koclukAlan', v)}
              sutun="ikili"
            />
            <TutarAlani
              etiket="Aylık koçluk ücreti"
              ipucu="Ders ücretine dahilse boş bırakın"
              deger={f.koclukUcret}
              onDegis={(v) => guncelle('koclukUcret', v)}
              hata={h('koclukUcret')}
            />
            {duzenleme && mevcut?.kocluk?.aktif && (tutarOku(f.koclukUcret) ?? 0) !== mevcut.kocluk.aylikUcret && (
              <p className="ipucu">Yeni koçluk ücreti bugünden itibaren işler; önceki aylar eski ücretle kalır.</p>
            )}
            <MetinAlani etiket="Hedefi (isteğe bağlı)" ipucu="Ör. Tıp Fakültesi" deger={f.hedef} onDegis={(v) => guncelle('hedef', v)} />
            <div className="dugme-satiri">
              <MetinAlani etiket="Hedef TYT neti" deger={f.hedefTytNet} onDegis={(v) => guncelle('hedefTytNet', v.replace(/[^\d.,]/g, ''))} />
              <MetinAlani etiket="Hedef AYT neti" deger={f.hedefAytNet} onDegis={(v) => guncelle('hedefAytNet', v.replace(/[^\d.,]/g, ''))} />
            </div>
          </>
        )}
      </>
    ),
  };

  // ---------- Düzenleme: tek sayfa ----------
  if (duzenleme) {
    return (
      <>
        <Baslik baslik="Bilgileri düzenle" alt={mevcut.ad} />
        <main className="sayfa sayfa--sekmesiz">
          <div className="form">
            <h2>Öğrenci</h2>
            {bolumler.kimlik}
            <hr className="ayrac" />
            <h2>İletişim</h2>
            {bolumler.iletisim}
            <hr className="ayrac" />
            <h2>Ücret</h2>
            {bolumler.ucret}
            <hr className="ayrac" />
            <h2>Koçluk</h2>
            {bolumler.kocluk}
            <hr className="ayrac" />
            <MetinAlani etiket="Notlar" deger={f.notlar} onDegis={(v) => guncelle('notlar', v)} cokSatir />
            <p className="ipucu">Ders günü ve saatlerini öğrencinin sayfasındaki "Ders saatleri" bölümünden değiştirebilirsiniz.</p>
            {hatalariGoster && Object.values(hatalar).some(Boolean) && (
              <div className="uyari uyari--kirmizi" role="alert">
                <span>
                  <span className="uyari__baslik">Kaydetmeden önce düzeltilmesi gerekenler:</span>
                  {Object.values(hatalar).filter(Boolean).join('. ')}
                </span>
              </div>
            )}
          </div>
        </main>
        <div className="alt-eylemler">
          <button type="button" className="dugme dugme--ikincil" onClick={vazgec}>
            Vazgeç
          </button>
          <button type="button" className="dugme dugme--ana" onClick={kaydet}>
            <Check aria-hidden /> Kaydet
          </button>
        </div>
      </>
    );
  }

  // ---------- Yeni öğrenci: adım adım ----------
  return (
    <>
      <Baslik baslik="Yeni öğrenci" alt={`Adım ${adim + 1} / ${ADIMLAR.length}: ${ADIMLAR[adim]}`} onYardim={yardim.ac} />
      <main className="sayfa sayfa--sekmesiz">
        <div className="ilerleme" aria-hidden style={{ marginTop: '1rem' }}>
          <span style={{ width: `${((adim + 1) / ADIMLAR.length) * 100}%` }} />
        </div>
        <div className="form">
          {adim === 0 && bolumler.kimlik}
          {adim === 1 && (
            <>
              <p className="ipucu">Veliye WhatsApp'tan mesaj atabilmem için telefon numarası gerekli. Bilmiyorsanız boş bırakın.</p>
              {bolumler.iletisim}
            </>
          )}
          {adim === 2 && bolumler.kocluk}
          {adim === SAATLER_ADIMI && <SaatlerAdimi saatler={f.saatler} setSaatler={(s) => guncelle('saatler', s)} koclukVar={!!f.koclukAktif} taslakBildir={(t) => (taslakSaatler.current = t)} />}
          {adim === 4 && bolumler.ucret}
          {adim === 5 && <Ozet f={f} />}
        </div>
      </main>
      <div className="alt-eylemler">
        {adim === 0 ? (
          <button type="button" className="dugme dugme--ikincil" onClick={vazgec}>
            Vazgeç
          </button>
        ) : (
          <button type="button" className="dugme dugme--ikincil" onClick={oncekiAdim}>
            <ChevronLeft aria-hidden /> Geri
          </button>
        )}
        {adim < ADIMLAR.length - 1 ? (
          <button type="button" className="dugme dugme--ana" onClick={ileri}>
            İleri <ChevronRight aria-hidden />
          </button>
        ) : (
          <button type="button" className="dugme dugme--basari" onClick={kaydet}>
            <Check aria-hidden /> Öğrenciyi kaydet
          </button>
        )}
      </div>
      {yardim.pencere}
    </>
  );
}

function SaatlerAdimi({
  saatler,
  setSaatler,
  koclukVar,
  taslakBildir,
}: {
  saatler: YeniSaat[];
  setSaatler: (s: YeniSaat[]) => void;
  koclukVar: boolean;
  taslakBildir?: (t: YeniSaat[]) => void;
}) {
  const veri = useDepo((s) => s.veri);
  const [ekleniyor, setEkleniyor] = useState(saatler.length === 0);
  const [gunler, setGunler] = useState<Gun[]>([]);
  const [saat, setSaat] = useState('');
  const [sure, setSure] = useState(90);
  const [tur, setTur] = useState<DersTuru>('ders');
  const [hata, setHata] = useState<string | null>(null);

  const cakisma = saat ? gunler.flatMap((gun) => programCakismasi(veri, gun, saat, sure, bugun()).map((c) => ({ ...c, gun }))) : [];

  useEffect(() => {
    taslakBildir?.(ekleniyor && saat ? gunler.map((gun) => ({ gun, saat, sureDk: sure, tur })) : []);
  }, [ekleniyor, gunler, saat, sure, tur, taslakBildir]);

  const ekle = () => {
    if (!gunler.length) return setHata('Günü seçin');
    if (!saat) return setHata('Saati seçin');
    const yeniler: YeniSaat[] = gunler.map((gun) => ({ gun, saat, sureDk: sure, tur }));
    const cakisan = cakisanSaat(saatler, yeniler);
    if (cakisan) return setHata(cakismaYazi(cakisan));
    setSaatler([...saatler, ...yeniler].sort(saateGore));
    setGunler([]);
    setSaat('');
    setHata(null);
    setEkleniyor(false);
  };

  return (
    <>
      <p>Her hafta hangi günler, saat kaçta ders yapıyorsunuz? Bir kere girmeniz yeterli, her hafta kendiliğinden tekrar eder.</p>
      {saatler.length > 0 && (
        <ul className="liste">
          {saatler.map((s, i) => (
            <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 0.25rem' }}>
              <span className="satir__govde">
                <span className="satir__ad">
                  {GUN_ADLARI[s.gun]} {s.saat}
                </span>
                <span className="satir__alt" style={{ display: 'block' }}>
                  {sureYazi(s.sureDk)}
                  {s.tur === 'kocluk' ? ' · Koçluk' : ''}
                </span>
              </span>
              <button type="button" className="dugme dugme--tehlike-cizgi dugme--kucuk" onClick={() => setSaatler(saatler.filter((_, j) => j !== i))}>
                <Trash2 aria-hidden /> Kaldır
              </button>
            </li>
          ))}
        </ul>
      )}
      {ekleniyor ? (
        <div className="kutu form" style={{ marginTop: 0 }}>
          <GunlerSecici deger={gunler} onDegis={(g) => { setGunler(g); setHata(null); }} />
          <SaatSecici etiket="Saat kaçta başlıyor?" deger={saat} onDegis={(s) => { setSaat(s); setHata(null); }} />
          <SureSecici deger={sure} onDegis={setSure} />
          {koclukVar && (
            <Secimler
              etiket="Bu saat ders mi, koçluk görüşmesi mi?"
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
                <span className="uyari__baslik">Bu saatte başka dersiniz var</span>
                {cakisma.map((c) => `${veri.ogrenciler.find((o) => o.id === c.ogrenciId)?.ad} (${GUN_ADLARI[c.gun]} ${c.saat}, ${sureYazi(c.sureDk)})`).join(', ')}
              </span>
            </div>
          )}
          {hata && <p className="alan__hata" role="alert">{hata}</p>}
          <button type="button" className="dugme dugme--ana dugme--tam" onClick={ekle}>
            <Check aria-hidden /> {gunler.length > 1 ? `${gunler.length} ders saatini ekle` : 'Bu saati ekle'}
          </button>
          {saatler.length > 0 && (
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setEkleniyor(false)}>
              Vazgeç
            </button>
          )}
        </div>
      ) : (
        <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setEkleniyor(true)}>
          <Plus aria-hidden /> {saatler.length ? 'Bir ders saati daha ekle' : 'Ders saati ekle'}
        </button>
      )}
      {saatler.length === 0 && !ekleniyor && <p className="ipucu">Saati henüz belli değilse boş bırakıp İleri'ye basabilirsiniz.</p>}
    </>
  );
}

function Ozet({ f }: { f: Form }) {
  const tip = { saatlik: 'saatlik', ders_basi: 'ders başı', aylik: 'aylık', paket: `${f.paketDers} derslik paket` }[f.ucretTipi ?? 'saatlik'];
  return (
    <>
      <p>Lütfen kontrol edin. Yanlış bir şey varsa Geri ile düzeltebilirsiniz.</p>
      <table className="bilgi-tablosu">
        <tbody>
          <tr><th>Ad</th><td><strong>{f.ad}</strong></td></tr>
          <tr><th>Sınıf</th><td>{sinifYazi({ sinif: f.sinif ?? 'diger' })}</td></tr>
          {f.veliAdi && <tr><th>Veli</th><td>{f.veliAdi}</td></tr>}
          {f.veliTelefon && <tr><th>Veli telefonu</th><td>{f.veliTelefon}</td></tr>}
          <tr>
            <th>Ders saatleri</th>
            <td>{f.saatler.length ? f.saatler.map((s) => `${GUN_ADLARI[s.gun]} ${s.saat} (${sureYazi(s.sureDk)}${s.tur === 'kocluk' && f.koclukAktif ? ', koçluk' : ''})`).join(', ') : 'Henüz yok'}</td>
          </tr>
          <tr><th>Ücret</th><td>{tl(tutarOku(f.ucretTutar) ?? 0)} ({tip})</td></tr>
          <tr><th>Koçluk</th><td>{f.koclukAktif ? `Evet${tutarOku(f.koclukUcret) ? `, aylık ${tl(tutarOku(f.koclukUcret)!)}` : ''}` : 'Hayır'}</td></tr>
        </tbody>
      </table>
    </>
  );
}
