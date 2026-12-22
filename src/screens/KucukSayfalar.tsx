import { useMemo, useState } from 'react';
import { CalendarPlus, Check, Coffee, Download, MessageCircle, RotateCcw, Trash2 } from 'lucide-react';
import { Baslik, BosDurum } from '../components/Iskelet';
import { MetinAlani, Secimler, TarihAlani } from '../components/Alanlar';
import { EkDersPenceresi } from '../components/EkDersPenceresi';
import { KonuTakibi } from '../components/KonuTakibi';
import { onayIste } from '../components/Onay';
import { islemler, useDepo } from '../store/depo';
import { bosSaatler, dersOlaylari, telafiBekleyenler, VARSAYILAN_CALISMA, type CalismaAraligi } from '../domain/program';
import { bosSaatlerMesaji } from '../domain/mesajlar';
import { KONU_KAYNAK_NOTU } from '../domain/konular';
import type { DersKaydi, Gun } from '../domain/types';
import { aralikYazi, bugun, gunEkle, GUN_ADLARI, haftaBasi, haftaninGunu, kisaTarih, simdikiDakika, sureYazi, uzunTarih } from '../lib/tarih';
import { useSimdi } from '../lib/useSimdi';
import { dosyaPaylas, whatsappMetinPaylas } from '../lib/paylas';
import { googleTakvimLinki, programIcs } from '../lib/takvim';
import { iphoneMu } from '../lib/kurulum';
import { ANDROID } from '../lib/yerel';

// ---------- Telefon takvimine ekle ----------

export function TakvimeEkle() {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const satirlar = veri.program
    .filter((s) => (!s.bitis || s.bitis >= bugunT) && veri.ogrenciler.some((o) => o.id === s.ogrenciId && !o.ayrilisTarihi))
    .sort((a, b) => a.gun - b.gun || a.saat.localeCompare(b.saat));
  const ad = (id: string) => veri.ogrenciler.find((o) => o.id === id)?.ad ?? '';
  const ilkTarih = (gun: Gun, enErken: string) => {
    let t = enErken > bugunT ? enErken : bugunT;
    while (haftaninGunu(t) !== gun) t = gunEkle(t, 1);
    return t;
  };

  const icsPaylas = async () => {
    await dosyaPaylas({
      dosyaAdi: 'ozel-dersler.ics',
      icerik: programIcs({ program: veri.program, ogrenciler: veri.ogrenciler, tatiller: veri.tatiller, bugunT }),
      tur: 'text/calendar',
      baslik: 'Özel ders programı',
    });
  };

  return (
    <>
      <Baslik baslik="Telefon takvimine ekle" geriYolu="/ayarlar" />
      <main className="sayfa">
        <p style={{ marginTop: '1rem' }}>
          {ANDROID
            ? 'Pergel derslerden önce zaten haber verir. Derslerinizi telefonun takviminde de görmek isterseniz buradan ekleyin. Bunu her ders saati için bir kere yapmanız yeterli.'
            : 'Dersleriniz telefonunuzun takvimine eklenirse, takvim her dersten önce size hatırlatır. Bunu her ders saati için bir kere yapmanız yeterli.'}
        </p>
        {satirlar.length === 0 ? (
          <p className="ipucu" style={{ marginTop: '1rem' }}>Henüz haftalık ders saati yok.</p>
        ) : iphoneMu() ? (
          <>
            <button type="button" className="dugme dugme--ana dugme--tam" style={{ marginTop: '1rem' }} onClick={icsPaylas}>
              <Download aria-hidden /> Bütün dersleri takvime ekle
            </button>
            <p className="ipucu" style={{ marginTop: '0.5rem' }}>Açılan ekranda "Tümünü ekle" ya da "Takvime ekle" seçeneğine dokunun.</p>
          </>
        ) : (
          <>
            <p className="ipucu" style={{ marginTop: '0.5rem' }}>
              Her satırdaki düğmeye dokunun. Google Takvim açılır; orada <strong>Kaydet</strong>'e basın, sonra bu sayfaya geri dönün.
            </p>
            <ul className="liste" style={{ marginTop: '1rem' }}>
              {satirlar.map((s) => (
                <li key={s.id} style={{ padding: '0.75rem 0.25rem' }}>
                  <div className="satir__ad">
                    {GUN_ADLARI[s.gun]} {s.saat}: {ad(s.ogrenciId)}
                  </div>
                  <div className="satir__alt">{sureYazi(s.sureDk)}{s.tur === 'kocluk' ? ' · Koçluk' : ''}</div>
                  <a
                    className="dugme dugme--ikincil dugme--kucuk"
                    style={{ marginTop: '0.5rem' }}
                    href={googleTakvimLinki({
                      baslik: `${s.tur === 'kocluk' ? 'Koçluk' : 'Ders'}: ${ad(s.ogrenciId)}`,
                      tarih: ilkTarih(s.gun, s.baslangic),
                      bitis: s.bitis,
                      saat: s.saat,
                      sureDk: s.sureDk,
                      haftalik: true,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <CalendarPlus aria-hidden /> Google Takvim'e ekle
                  </a>
                </li>
              ))}
            </ul>
            <hr className="ayrac" />
            <p className="ipucu">Samsung Takvim ya da başka bir takvim kullanıyorsanız hepsini tek dosyayla ekleyebilirsiniz:</p>
            <button type="button" className="dugme dugme--sade dugme--tam" style={{ marginTop: '0.5rem' }} onClick={icsPaylas}>
              {ANDROID ? <><CalendarPlus aria-hidden /> Bütün dersleri takvime ekle</> : <><Download aria-hidden /> Takvim dosyası olarak indir</>}
            </button>
          </>
        )}
        <p className="ipucu" style={{ marginTop: '1.5rem' }}>
          Not: Ders saatini sonradan değiştirirseniz takvimdeki eski etkinliği takvim uygulamasından silip yenisini ekleyin.
        </p>
      </main>
    </>
  );
}

// ---------- Telafi bekleyenler ----------

export function Telafi() {
  const veri = useDepo((s) => s.veri);
  const bekleyen = useMemo(() => telafiBekleyenler(veri), [veri]);
  const [secili, setSecili] = useState<DersKaydi | null>(null);
  const ad = (id: string) => veri.ogrenciler.find((o) => o.id === id)?.ad ?? '';

  return (
    <>
      <Baslik baslik="Telafi bekleyenler" geriYolu="/bugun" />
      <main className="sayfa">
        {bekleyen.length === 0 ? (
          <BosDurum Simge={Check} baslik="Telafisi bekleyen ders yok" metin="Bütün iptal edilen derslerin telafisi ayarlanmış." />
        ) : (
          <>
            <p style={{ marginTop: '1rem' }}>Bu derslerin telafisi henüz yapılmadı. Bir gün belirleyin ya da telafiye gerek yoksa işaretleyin.</p>
            <ul className="liste" style={{ marginTop: '1rem' }}>
              {bekleyen.map((d) => (
                <li key={d.id} style={{ padding: '0.875rem 0.25rem' }}>
                  <div className="satir__ad">{ad(d.ogrenciId)}</div>
                  <div className="satir__alt">
                    {uzunTarih(d.tarih)} {d.saat}, {sureYazi(d.sureDk)}
                    {d.not ? `. Not: ${d.not}` : ''}
                  </div>
                  <div className="dugme-satiri" style={{ marginTop: '0.625rem' }}>
                    <button type="button" className="dugme dugme--ana dugme--kucuk" onClick={() => setSecili(d)}>
                      <CalendarPlus aria-hidden /> Gün belirle
                    </button>
                    <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => islemler.dersKaydiGuncelle(d.id, { telafi: 'gerek_yok' }, `${ad(d.ogrenciId)}: telafi gerekmiyor`)}>
                      Gerek yok
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
      <EkDersPenceresi acik={!!secili} telafiIcin={secili ?? undefined} onKapat={() => setSecili(null)} />
    </>
  );
}

// ---------- Tatiller ----------

const TATIL_ADLARI = ['Ramazan Bayramı', 'Kurban Bayramı', 'Sömestr tatili', 'Yılbaşı', 'İzin', 'Hastalık'];

export function Tatiller() {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const [ekle, setEkle] = useState(false);
  const [ad, setAd] = useState('');
  const [bas, setBas] = useState(bugunT);
  const [bit, setBit] = useState(gunEkle(bugunT, 3));
  const etkilenen = useMemo(
    () => (bas <= bit ? dersOlaylari(veri, bas, bit, bugunT).filter((o) => !o.kayit?.ekDers && (o.durum === 'planli' || (o.durum === 'yapildi' && o.otomatik))).length : 0),
    [veri, bas, bit, bugunT],
  );
  const tatiller = [...veri.tatiller].sort((a, b) => b.bas.localeCompare(a.bas));

  return (
    <>
      <Baslik baslik="Tatil ve izinler" geriYolu="/hafta" />
      <main className="sayfa">
        <p style={{ marginTop: '1rem' }}>
          Bayram, sömestr tatili ya da izin günlerini ekleyin. O günlerdeki bütün dersler kendiliğinden "tatil" olur; ücret yazılmaz, telafi listesine düşmez.
        </p>
        {!ekle ? (
          <button type="button" className="dugme dugme--ana dugme--tam" style={{ marginTop: '1rem' }} onClick={() => setEkle(true)}>
            <Coffee aria-hidden /> Tatil / izin ekle
          </button>
        ) : (
          <div className="kutu form">
            <Secimler etiket="Ne tatili?" secenekler={TATIL_ADLARI.map((t) => ({ deger: t, etiket: t }))} deger={TATIL_ADLARI.includes(ad) ? ad : null} onDegis={setAd} sutun="ikili" />
            <MetinAlani etiket="Ya da kendiniz yazın" deger={ad} onDegis={setAd} />
            <TarihAlani etiket="İlk gün" deger={bas} onDegis={(v) => { setBas(v); if (v > bit) setBit(v); }} hizli="gelecek" />
            <TarihAlani etiket="Son gün" deger={bit} onDegis={setBit} hizli="gelecek" hata={bit < bas ? 'Son gün ilk günden önce olamaz' : null} />
            <p className="ipucu" aria-live="polite">Bu aralıkta {etkilenen} ders yapılmayacak.</p>
            <button
              type="button"
              className="dugme dugme--ana dugme--tam"
              disabled={bit < bas}
              onClick={() => {
                islemler.tatilEkle({ ad: ad.trim() || 'Tatil', bas, bit });
                setEkle(false);
                setAd('');
              }}
            >
              <Check aria-hidden /> Kaydet
            </button>
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setEkle(false)}>
              Vazgeç
            </button>
          </div>
        )}
        {tatiller.length > 0 && (
          <ul className="liste" style={{ marginTop: '1.5rem' }}>
            {tatiller.map((t) => (
              <li key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 0.25rem' }}>
                <span className="satir__govde">
                  <span className="satir__ad" style={{ display: 'block' }}>{t.ad}</span>
                  <span className="satir__alt">{aralikYazi(t.bas, t.bit, bugunT)}</span>
                </span>
                <button
                  type="button"
                  className="dugme dugme--tehlike-cizgi dugme--kucuk"
                  onClick={async () => {
                    if (await onayIste({ baslik: `${t.ad} silinsin mi?`, metin: 'O günlerdeki dersler yeniden programda görünür.', evet: 'Evet, sil', tehlikeli: true })) islemler.tatilSil(t.id);
                  }}
                >
                  <Trash2 aria-hidden /> Sil
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

// ---------- Boş saatler ----------

const HAFTA_ICI_BAS = ['14:00', '15:00', '16:00', '17:00'];
const HAFTA_ICI_BIT = ['20:00', '21:00', '22:00'];
const HAFTA_SONU_BAS = ['09:00', '10:00', '11:00', '12:00'];
const HAFTA_SONU_BIT = ['18:00', '19:00', '20:00', '21:00'];

export function BosSaatler() {
  const veri = useDepo((s) => s.veri);
  const simdi = useSimdi();
  const bugunT = bugun(simdi);
  const [gelecek, setGelecek] = useState(false);
  const [ayarAcik, setAyarAcik] = useState(false);
  const c = veri.ayarlar.calisma ?? { haftaIci: { bas: '16:00', bit: '21:00' }, haftaSonu: { bas: '10:00', bit: '19:00' } };
  const calisma: Record<Gun, CalismaAraligi | null> = { ...VARSAYILAN_CALISMA };
  for (const g of [1, 2, 3, 4, 5] as Gun[]) calisma[g] = c.haftaIci;
  for (const g of [6, 7] as Gun[]) calisma[g] = c.haftaSonu;
  const pazartesi = gunEkle(haftaBasi(bugunT), gelecek ? 7 : 0);
  const gunler = bosSaatler(veri, pazartesi, bugunT, calisma, 60, simdikiDakika(simdi)).filter((g) => g.tarih >= bugunT);
  const hicYok = gunler.every((g) => !g.araliklar.length);
  const kaydet = (p: Partial<typeof c>) => islemler.ayarlariGuncelle({ calisma: { ...c, ...p } }, 'Çalışma saatleri kaydedildi');

  return (
    <>
      <Baslik baslik="Boş saatlerim" alt={gelecek ? 'Gelecek hafta' : 'Bu hafta'} geriYolu="/hafta" />
      <main className="sayfa">
        <p style={{ marginTop: '1rem' }}>Yeni bir öğrenci "hangi saatler müsait?" diye sorduğunda bu listeyi gönderebilirsiniz.</p>
        <Secimler
          etiket="Hangi hafta?"
          etiketGizli
          secenekler={[
            { deger: 'bu', etiket: 'Bu hafta' },
            { deger: 'gelecek', etiket: 'Gelecek hafta' },
          ]}
          deger={gelecek ? 'gelecek' : 'bu'}
          onDegis={(v) => setGelecek(v === 'gelecek')}
          sutun="ikili"
        />
        <ul className="liste" style={{ marginTop: '1rem' }}>
          {gunler.map((g) => (
            <li key={g.tarih} style={{ padding: '0.75rem 0.25rem' }}>
              <div className="satir__ad">
                {GUN_ADLARI[g.gun]} <span style={{ fontWeight: 400 }} className="ipucu">{kisaTarih(g.tarih, bugunT)}</span>
              </div>
              <div>{g.araliklar.length ? g.araliklar.map((a) => `${a.bas}–${a.bit}`).join(', ') : <span className="ipucu">Boş saat yok</span>}</div>
            </li>
          ))}
        </ul>
        <button type="button" className="dugme dugme--whatsapp dugme--tam" style={{ marginTop: '1rem' }} disabled={hicYok} onClick={() => whatsappMetinPaylas(bosSaatlerMesaji({ ogretmen: veri.ayarlar.ogretmenAdi, gunler }))}>
          <MessageCircle aria-hidden /> WhatsApp ile gönder
        </button>
        <p className="ipucu" style={{ marginTop: '0.5rem' }}>{hicYok ? 'Bu hafta boş saat kalmadı.' : 'WhatsApp açılınca kime göndereceğinizi seçin.'}</p>

        <button type="button" className="dugme dugme--sade dugme--tam" style={{ marginTop: '1.5rem' }} aria-expanded={ayarAcik} onClick={() => setAyarAcik(!ayarAcik)}>
          {ayarAcik ? 'Çalışma saatlerini gizle' : 'Çalışma saatlerimi değiştir'}
        </button>
        {ayarAcik && (
          <div className="form">
            <Secimler etiket="Hafta içi başlangıç" secenekler={HAFTA_ICI_BAS.map((s) => ({ deger: s, etiket: s }))} deger={c.haftaIci.bas} onDegis={(v) => kaydet({ haftaIci: { ...c.haftaIci, bas: v } })} sutun="dortlu" />
            <Secimler etiket="Hafta içi bitiş" secenekler={HAFTA_ICI_BIT.map((s) => ({ deger: s, etiket: s }))} deger={c.haftaIci.bit} onDegis={(v) => kaydet({ haftaIci: { ...c.haftaIci, bit: v } })} sutun="uclu" />
            <Secimler
              etiket="Hafta sonu ders veriyor musunuz?"
              secenekler={[
                { deger: 'evet', etiket: 'Evet' },
                { deger: 'hayir', etiket: 'Hayır' },
              ]}
              deger={c.haftaSonu ? 'evet' : 'hayir'}
              onDegis={(v) => kaydet({ haftaSonu: v === 'evet' ? { bas: '10:00', bit: '19:00' } : null })}
              sutun="ikili"
            />
            {c.haftaSonu && (
              <>
                <Secimler etiket="Hafta sonu başlangıç" secenekler={HAFTA_SONU_BAS.map((s) => ({ deger: s, etiket: s }))} deger={c.haftaSonu.bas} onDegis={(v) => kaydet({ haftaSonu: { ...c.haftaSonu!, bas: v } })} sutun="dortlu" />
                <Secimler etiket="Hafta sonu bitiş" secenekler={HAFTA_SONU_BIT.map((s) => ({ deger: s, etiket: s }))} deger={c.haftaSonu.bit} onDegis={(v) => kaydet({ haftaSonu: { ...c.haftaSonu!, bit: v } })} sutun="dortlu" />
              </>
            )}
          </div>
        )}
      </main>
    </>
  );
}

// ---------- Konu takibi (ders öğrencileri için) ----------

export function KonularSayfasi({ id }: { id: string }) {
  const o = useDepo((s) => s.veri.ogrenciler.find((x) => x.id === id));
  if (!o) {
    return (
      <>
        <Baslik baslik="Öğrenci bulunamadı" geriYolu="/ogrenciler" />
        <main className="sayfa" />
      </>
    );
  }
  return (
    <>
      <Baslik baslik="Konu takibi" alt={o.ad} geriYolu={`/ogrenci/${o.id}`} />
      <main className="sayfa">
        <p style={{ marginTop: '1rem' }}>Bir konuya dokunun ve durumunu seçin. Böylece hangi konuların bittiğini ve neyin tekrar gerektiğini görürsünüz.</p>
        <KonuTakibi ogrenci={o} />
        <details style={{ marginTop: '1.5rem' }}>
          <summary className="ipucu" style={{ cursor: 'pointer', minHeight: 48, display: 'flex', alignItems: 'center' }}>Konu listeleri nereden geldi?</summary>
          <p className="ipucu">{KONU_KAYNAK_NOTU}</p>
        </details>
      </main>
    </>
  );
}

// ---------- Yardım: sorular ve cevaplar ----------

const SSS: { s: string; c: string }[] = [
  { s: 'Ders yapıldı, bir şey yapmam gerekiyor mu?', c: 'Hayır. İsterseniz "Bugün" sayfasında yeşil "Yapıldı" düğmesine dokunun. Dokunmasanız da gün bitince ders kendiliğinden "yapıldı" sayılır.' },
  { s: 'Ders iptal oldu, ne yapmalıyım?', c: '"Bugün" sayfasında dersin altındaki "İptal / ertele" düğmesine dokunun. Başka bir günün dersi için "Program" sayfasında derse dokunup "Dersi iptal et / ertele" deyin. Sonra kimin iptal ettiğini seçin. Yalnızca o ders iptal olur, sonraki haftalar değişmez. Telafi yapılacaksa "Evet, telafi yapacağız"a dokunun; ders "Telafi bekleyenler" listesine eklenir.' },
  { s: 'Geçen derste ne işlemiştik, ödev neydi?', c: 'Dersten sonra derse dokunup "Konu ve ödev yaz" derseniz, sonraki derste "Bugün" sayfasında kendiliğinden görünür. Ödevi yapıp yapmadığını da oradan işaretlersiniz.' },
  { s: 'Veliye öğrencinin nasıl gittiğini nasıl anlatırım?', c: 'Öğrencinin sayfasında "Aylık gelişim raporu"na dokunun. İsterseniz bir not yazın, sonra "Raporu PDF olarak gönder" deyip WhatsApp\'tan veliyi seçin. Ödeme bilgisi, siz eklemedikçe raporda yazmaz.' },
  { s: 'Dersi başka bir güne aldık.', c: 'Derse dokunun → "Dersi iptal et / ertele" → "Başka bir güne aldık". Yeni günü ve saati seçin. İsterseniz veliye yeni saati WhatsApp ile bildirebilirsiniz.' },
  { s: 'Dersi yanlışlıkla iptal ettim ya da öğrenci sonradan geleceğini söyledi.', c: '"Program" sayfasında üstü çizili derse dokunun, "İptali kaldır, ders yapılacak" deyin.' },
  { s: 'Öğrenci dersi tamamen bıraktı.', c: 'Öğrencinin sayfasında en alttaki "Bu öğrenciyle çalışmayı bitir" düğmesine dokunun. Sonraki dersleri programdan kalkar, yeni ücret yazılmaz. Geçmiş dersleri, ödemeleri ve varsa borcu silinmez. Geri dönerse "Öğrenciler" sayfasının altındaki "Ayrılan öğrenciler" bölümünden yeniden başlatabilirsiniz.' },
  { s: 'Veli ödeme yaptı.', c: '"Ödeme" sekmesinde büyük "Ödeme aldım" düğmesine dokunun, öğrenciyi seçin. Borcun tamamı kendiliğinden yazılır; farklıysa değiştirip "Kaydet"e basın.' },
  { s: 'Ödemeyi yanlış yazdım.', c: '"Ödeme" sekmesindeki "Son alınan ödemeler" listesinde o ödemeye dokunun. Tutarı ya da tarihi düzeltip "Kaydet"e basın; hiç almadıysanız "Bu ödemeyi sil"e dokunun. Daha eski ödemeler öğrencinin "Hesap dökümü" sayfasındadır.' },
  { s: 'Borç nasıl hesaplanıyor?', c: 'Saatlik ya da ders başı ücrette yapılan her ders borca eklenir. Aylık ücrette her ay aynı gün bir aylık ücret eklenir. Pakette paket bitince yeni paket ücreti eklenir. Öğrencinin "Hesap dökümü" sayfası hepsini kalem kalem gösterir.' },
  { s: 'Öğrencinin ders günü kalıcı olarak değişti.', c: 'Öğrencinin sayfasında "Ders saatleri" bölümünde eski saate dokunun, yeni günü ve saati seçin. Geçmiş dersler ve ödemeler bozulmaz.' },
  { s: 'Bayram ya da tatil var, dersler olmayacak.', c: '"Program" sayfasının altındaki "Tatil / izin ekle" düğmesine dokunun, ilk ve son günü seçin. O günlerdeki bütün dersler tek seferde iptal olur.' },
  { s: 'Yanlışlıkla bir şeye dokundum.', c: 'Her işlemden sonra altta çıkan "Geri al" düğmesine basın. Kaçırdıysanız Ayarlar sayfasındaki "Son işlemi geri al" düğmesini kullanın.' },
  { s: 'Veliye nasıl mesaj gönderirim?', c: 'Yeşil WhatsApp düğmelerine dokunun. Mesaj hazır yazılmış olarak WhatsApp açılır. İsterseniz değiştirin, sonra WhatsApp\'ta "Gönder"e siz basın. Uygulama kendi kendine mesaj göndermez.' },
  { s: 'Telefonum bozulursa ya da değişirse bilgilerim ne olur?', c: 'Bilgiler yalnızca bu telefonda durur. Bu yüzden Ayarlar sayfasından ara sıra "Yedek al ve gönder" ile yedeği kendinize WhatsApp ya da e-posta ile gönderin. Yeni telefonda "Yedekten geri yükle" ile her şey geri gelir.' },
  { s: 'İnternet olmadan çalışır mı?', c: 'Evet. Ders, ödeme ve koçluk kayıtları internetsiz çalışır. Yalnızca WhatsApp mesajı ve Google Takvim için internet gerekir.' },
  { s: 'Yazılar küçük geliyor.', c: 'Ayarlar sayfasında "Yazı boyutu" bölümünden "Büyük" ya da "Çok büyük"ü seçin.' },
  ...(ANDROID
    ? [
        { s: 'Ders hatırlatmalarını nasıl açar ya da kapatırım?', c: 'Ayarlar sayfasında "Ders hatırlatmaları" bölümünden. Dersten ne kadar önce haber verileceğini de orada seçersiniz. İptal ettiğiniz ya da tatile denk gelen dersler için hatırlatma gelmez.' },
        { s: 'Hatırlatma gelmiyor.', c: 'Ayarlar sayfasında "Ders hatırlatmaları" bölümünü açın. İzin eksikse orada "İzin ver" düğmesi çıkar. İzinler tamamsa "Hatırlatma gelmiyor mu?" düğmesine dokunun, orada yazanları sırayla yapın.' },
        { s: 'Derslerimi telefonun takvimine ekleyebilir miyim?', c: 'Evet. Ayarlar → "Derslerimi telefon takvimine ekle".' },
      ]
    : [{ s: 'Derslerimi telefonun takvimine ekleyebilir miyim?', c: 'Evet. Ayarlar → "Derslerimi telefon takvimine ekle". Takvim her dersten önce size hatırlatma gösterir.' }]),
  { s: 'Deneme neti nasıl hesaplanıyor?', c: 'Her test için doğru sayısından yanlış sayısının dörtte biri çıkarılır (4 yanlış 1 doğruyu götürür). Boş bırakılan sorular neti etkilemez.' },
];

export function YardimSayfasi() {
  return (
    <>
      <Baslik baslik="Sorular ve cevaplar" geriYolu="/bugun" />
      <main className="sayfa">
        <p style={{ marginTop: '1rem' }}>Bir soruya dokunun, cevabı açılsın.</p>
        <div style={{ marginTop: '1rem', borderTop: '1px solid var(--cizgi)' }}>
          {SSS.map((x) => (
            <details key={x.s} className="sss">
              <summary>{x.s}</summary>
              <p style={{ padding: '0 0.25rem 1rem' }}>{x.c}</p>
            </details>
          ))}
        </div>
        <div className="uyari uyari--mavi" style={{ marginTop: '1.5rem' }}>
          <RotateCcw aria-hidden />
          <span>Takıldığınız bir şey olursa içiniz rahat olsun: her işlem geri alınabilir ve uygulama her gün kendiliğinden yedek alır.</span>
        </div>
      </main>
    </>
  );
}
