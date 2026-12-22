import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Send } from 'lucide-react';
import { Baslik, BosDurum } from '../components/Iskelet';
import { MetinAlani } from '../components/Alanlar';
import { CizgiGrafik } from '../components/Grafikler';
import { OdevRozeti } from '../components/GecenDers';
import { islemler, useDepo } from '../store/depo';
import { aylikGelisim, gelisimBosMu, odevOzeti, type AylikGelisim } from '../domain/gelisim';
import { aylikRapor, ogrenciHesabi } from '../domain/hesap';
import { net, netYazi, toplamNet } from '../domain/kocluk';
import { konuAdi } from '../domain/konular';
import { gelisimRaporuMesaji } from '../domain/mesajlar';
import { iletisim, sinifYazi } from '../domain/ogrenci';
import type { DenemeTuru, OdevDurumu, Ogrenci } from '../domain/types';
import { AY_ADLARI, ayAdi, ayAnahtari, ayEkle, bugun, kisaTarih, toplamSaatYazi } from '../lib/tarih';
import { dosyaPaylas } from '../lib/paylas';
import { tl } from '../lib/para';
import { raporPdf, type RaporParcasi } from '../lib/raporCizimi';

const TURLER: DenemeTuru[] = ['TYT', 'AYT'];
const ODEV_RAPOR_YAZISI: Record<OdevDurumu, string> = { yapti: 'tam', yarim: 'yarım', yapmadi: 'yapılmadı' };

/** Veliye gönderilecek aylık gelişim raporu: önizleme, öğretmen notu ve PDF olarak gönderme */
export function GelisimRaporu({ id }: { id: string }) {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const [ay, setAy] = useState(ayAnahtari(bugunT));
  const o = veri.ogrenciler.find((x) => x.id === id);

  if (!o) {
    return (
      <>
        <Baslik baslik="Öğrenci bulunamadı" geriYolu="/ogrenciler" />
        <main className="sayfa" />
      </>
    );
  }
  const buAyMi = ay === ayAnahtari(bugunT);
  return (
    <>
      <Baslik baslik="Gelişim raporu" alt={o.ad} geriYolu={`/ogrenci/${o.id}`} />
      <main className="sayfa">
        <div className="hafta-gezgini">
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setAy(ayAnahtari(ayEkle(`${ay}-01`, -1)))}>
            <ChevronLeft aria-hidden /> Önceki
          </button>
          <div className="hafta-gezgini__metin" aria-live="polite">{ayAdi(ay)}</div>
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" disabled={buAyMi} onClick={() => setAy(ayAnahtari(ayEkle(`${ay}-01`, 1)))}>
            Sonraki <ChevronRight aria-hidden />
          </button>
        </div>
        <RaporIcerigi key={`${o.id}-${ay}`} ogrenci={o} ay={ay} bugunT={bugunT} />
      </main>
    </>
  );
}

function RaporIcerigi({ ogrenci: o, ay, bugunT }: { ogrenci: Ogrenci; ay: string; bugunT: string }) {
  const veri = useDepo((s) => s.veri);
  const g = useMemo(() => aylikGelisim(veri, o.id, ay, bugunT), [veri, o.id, ay, bugunT]);
  const [ucretli, setUcretli] = useState(false);
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const grafikler = useRef<HTMLDivElement>(null);
  const kisi = iletisim(o);

  // Öğretmen notu: kutudan çıkınca (ya da sayfadan ayrılınca) kaydedilir
  const kayitliNot = veri.raporNotlari[o.id]?.[ay] ?? '';
  const [not, setNot] = useState(kayitliNot);
  const [yuklenen, setYuklenen] = useState(kayitliNot);
  if (kayitliNot !== yuklenen) {
    // Kaydedildi ya da geri alındı
    setYuklenen(kayitliNot);
    setNot(kayitliNot);
  }
  const notuKaydet = () => {
    if (not.trim() !== kayitliNot) islemler.raporNotuYaz(o.id, ay, not);
  };
  const cikarkenKaydet = useRef(notuKaydet);
  cikarkenKaydet.current = notuKaydet;
  useEffect(() => () => cikarkenKaydet.current(), []);

  if (gelisimBosMu(g)) {
    return <BosDurum Simge={FileText} baslik="Bu ay kayıt yok" metin="Yapılan ders ya da deneme olunca rapor burada hazır olur." />;
  }

  const grafikTurleri = TURLER.filter((t) => g.denemeler.some((d) => d.tur === t) && g.netGecmisi[t].length > 1);
  const ucretSatirlari = ucretli ? ucretBilgisi() : [];

  function ucretBilgisi(): string[] {
    const odenen = aylikRapor(veri, ay, bugunT).ogrenciler.find((x) => x.ogrenciId === o.id)?.odeme ?? 0;
    const bakiye = ogrenciHesabi(veri, o.id, bugunT).bakiye;
    return [
      `${AY_ADLARI[Number(ay.slice(5)) - 1]} ayında alınan ödeme: ${tl(odenen)}`,
      bakiye > 0.009 ? `Bugünkü borç (${kisaTarih(bugunT)}): ${tl(bakiye)}` : 'Borç yok',
    ];
  }

  const gonder = async () => {
    setHazirlaniyor(true);
    try {
      const svgler = [...(grafikler.current?.querySelectorAll<SVGSVGElement>('svg.grafik') ?? [])];
      const pdf = await raporPdf({
        baslik: `${o.ad}: gelişim raporu`,
        altBaslik: `${ayAdi(ay)}, ${sinifYazi(o)}`,
        altBilgi: [veri.ayarlar.ogretmenAdi.trim(), `${kisaTarih(bugunT, '')} tarihinde hazırlandı`].filter(Boolean).join(', '),
        parcalar: raporParcalari({ g, not: not.trim(), ucretSatirlari, grafikler: grafikTurleri.map((tur, i) => ({ tur, svg: svgler[i] })) }),
      });
      await dosyaPaylas({
        dosyaAdi: `${o.ad} ${ayAdi(ay)} gelişim raporu.pdf`.replace(/[\\/:*?"<>|]/g, ' '),
        icerik: pdf,
        tur: 'application/pdf',
        baslik: `${o.ad} gelişim raporu`,
        metin: gelisimRaporuMesaji({ ogrenci: o, ogretmen: veri.ayarlar.ogretmenAdi, ayAdi: ayAdi(ay).split(' ')[0] }),
      });
    } catch (e) {
      console.error('Rapor hazırlanamadı', e);
      useDepo.getState().bildir('Rapor hazırlanamadı. Lütfen yeniden deneyin.', 'hata');
    } finally {
      setHazirlaniyor(false);
    }
  };

  const odevler = odevOzeti(g.odevler);
  return (
    <>
      <div className="ozet">
        {ozetKutulari(g).map((k) => (
          <div key={k.etiket} className="ozet__kutu">
            <div className="ozet__deger">{k.deger}</div>
            <div className="ozet__etiket">{k.etiket}</div>
          </div>
        ))}
      </div>
      {ay === ayAnahtari(bugunT) && <p className="ipucu" style={{ marginTop: '0.5rem' }}>Bu ay henüz bitmedi; bugüne kadarki dersler sayıldı.</p>}

      <section className="bolum" aria-labelledby="rapor-dersler">
        <h2 id="rapor-dersler">İşlenen konular ve ödevler</h2>
        {g.dersler.length === 0 ? (
          <p className="ipucu" style={{ marginTop: '0.5rem' }}>Bu ay konu ya da ödev yazılmamış. Derse dokunup <strong>Konu ve ödev yaz</strong> derseniz burada görünür.</p>
        ) : (
          <>
            {odevler && <p style={{ marginTop: '0.25rem' }}>Kontrol edilen ödevler: {odevler}</p>}
            <ul className="liste" style={{ marginTop: '0.5rem' }}>
              {g.dersler.map((d, i) => (
                <li key={i} style={{ padding: '0.75rem 0.25rem', overflowWrap: 'anywhere' }}>
                  <strong style={{ display: 'block' }}>{kisaTarih(d.tarih, bugunT)}</strong>
                  {d.konu && <span style={{ display: 'block' }}>{d.konu}</span>}
                  {d.odev && <span className="satir__alt" style={{ display: 'block' }}>Ödev: {d.odev}</span>}
                  {d.odev && d.odevDurumu && <OdevRozeti durum={d.odevDurumu} />}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {g.denemeler.length > 0 && (
        <section className="bolum" aria-labelledby="rapor-denemeler">
          <h2 id="rapor-denemeler">Denemeler</h2>
          <ul className="liste" style={{ marginTop: '0.5rem' }}>
            {g.denemeler.map((d) => (
              <li key={d.id} style={{ padding: '0.75rem 0.25rem' }}>
                <strong>{d.ad}</strong>: {netYazi(toplamNet(d))} net
                <span className="satir__alt" style={{ display: 'block' }}>{kisaTarih(d.tarih, bugunT)}</span>
              </li>
            ))}
          </ul>
          <div ref={grafikler}>
            {grafikTurleri.map((tur) => (
              <div key={tur} style={{ marginTop: '1rem' }}>
                <h3>{tur} netleri</h3>
                <CizgiGrafik
                  baslik={`${tur} toplam net gelişimi`}
                  hedef={tur === 'TYT' ? o.kocluk?.hedefTytNet : o.kocluk?.hedefAytNet}
                  veriler={g.netGecmisi[tur].map((d) => ({
                    etiket: `${Number(d.tarih.slice(8))} ${AY_ADLARI[Number(d.tarih.slice(5, 7)) - 1]}`,
                    uzunEtiket: `${kisaTarih(d.tarih, bugunT)}, ${d.ad}`,
                    deger: toplamNet(d),
                  }))}
                />
              </div>
            ))}
          </div>
          {g.tekrarKonulari.length > 0 && (
            <>
              <h3 style={{ marginTop: '1rem' }}>Tekrar edilecek konular</h3>
              <ul className="konu-listesi">
                {g.tekrarKonulari.slice(0, 5).map((k) => (
                  <li key={k.anahtar}>{konuAdi(k.anahtar)}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <section className="bolum form" onBlur={notuKaydet}>
        <MetinAlani
          etiket="Öğretmen notu (isteğe bağlı)"
          ipucu="Raporun sonunda veliye görünür"
          deger={not}
          onDegis={setNot}
          cokSatir
          yerTutucu="ör. Bu ay derslere çok istekli geldi, problemlerde hızlandı."
        />
      </section>

      <div className="dugme-yigini" style={{ marginTop: '1rem' }}>
        <button type="button" role="checkbox" aria-checked={ucretli} className="secim" onClick={() => setUcretli(!ucretli)}>
          Rapora ödeme ve borcu da ekle
        </button>
        {ucretSatirlari.length > 0 && (
          <div className="not-kutusu" style={{ marginTop: 0 }}>
            {ucretSatirlari.map((s) => (
              <div key={s}>{s}</div>
            ))}
          </div>
        )}
        <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => void gonder()} disabled={hazirlaniyor}>
          <Send aria-hidden /> {hazirlaniyor ? 'Hazırlanıyor…' : 'Raporu PDF olarak gönder'}
        </button>
        <p className="ipucu">
          Açılan listeden WhatsApp'a dokunun, sonra {kisi?.kime === 'ogrenci' ? 'öğrenciyi' : o.veliAdi ? `veliyi (${o.veliAdi})` : 'veliyi'} seçin. Kendinize yazdığınız ders ve görüşme notları rapora girmez.
        </p>
      </div>
    </>
  );
}

function ozetKutulari(g: AylikGelisim): { deger: string; etiket: string }[] {
  return [
    { deger: `${g.dersSayisi} ders`, etiket: g.dersSayisi ? `toplam ${toplamSaatYazi(g.dersDakika)}` : 'bu ay' },
    ...(g.koclukSayisi ? [{ deger: String(g.koclukSayisi), etiket: 'koçluk görüşmesi' }] : []),
    ...(g.denemeler.length ? [{ deger: String(g.denemeler.length), etiket: 'deneme' }] : []),
  ];
}

function raporParcalari(p: {
  g: AylikGelisim;
  not: string;
  ucretSatirlari: string[];
  grafikler: { tur: DenemeTuru; svg: SVGSVGElement | undefined }[];
}): RaporParcasi[] {
  const { g } = p;
  const sonuc: RaporParcasi[] = [{ tur: 'ozet', kutular: ozetKutulari(g) }];
  if (g.dersler.length) {
    sonuc.push({ tur: 'baslik', metin: 'İşlenen konular ve ödevler' });
    const odevler = odevOzeti(g.odevler);
    if (odevler) sonuc.push({ tur: 'metin', metin: `Kontrol edilen ödevler: ${odevler}` });
    sonuc.push({
      tur: 'tablo',
      basliklar: ['Tarih', 'Konu', 'Verilen ödev'],
      oranlar: [0.17, 0.43, 0.4],
      satirlar: g.dersler.map((d) => [
        kisaTarih(d.tarih, d.tarih),
        d.konu ?? '',
        d.odev ? `${d.odev}${d.odevDurumu ? ` (${ODEV_RAPOR_YAZISI[d.odevDurumu]})` : ''}` : '',
      ]),
    });
  }
  if (g.denemeler.length) {
    sonuc.push({ tur: 'baslik', metin: 'Denemeler' });
    sonuc.push({
      tur: 'tablo',
      basliklar: ['Tarih', 'Deneme', 'Testlere göre net', 'Toplam'],
      oranlar: [0.17, 0.27, 0.42, 0.14],
      satirlar: g.denemeler.map((d) => [
        kisaTarih(d.tarih, d.tarih),
        d.ad,
        d.bolumler.map((b) => `${b.ad} ${netYazi(net(b))}`).join(', '),
        `${netYazi(toplamNet(d))} net`,
      ]),
    });
    for (const { tur, svg } of p.grafikler) {
      if (svg) sonuc.push({ tur: 'baslik', metin: `${tur} netlerinin gelişimi` }, { tur: 'grafik', svg });
    }
  }
  if (g.tekrarKonulari.length) {
    sonuc.push({ tur: 'baslik', metin: 'Tekrar edilecek konular' });
    sonuc.push({ tur: 'metin', metin: g.tekrarKonulari.slice(0, 5).map((k) => konuAdi(k.anahtar)).join(', ') });
  }
  if (p.not) sonuc.push({ tur: 'baslik', metin: 'Öğretmenin notu' }, { tur: 'metin', metin: p.not });
  if (p.ucretSatirlari.length) sonuc.push({ tur: 'baslik', metin: 'Ödeme' }, { tur: 'metin', metin: p.ucretSatirlari.join('\n') });
  return sonuc;
}
