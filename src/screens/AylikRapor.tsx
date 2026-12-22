import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { CubukGrafik } from '../components/Grafikler';
import { useDepo } from '../store/depo';
import { aylikRapor, sonAylar } from '../domain/hesap';
import { AY_ADLARI, ayAdi, ayAnahtari, ayEkle, bugun, toplamSaatYazi } from '../lib/tarih';
import { tl } from '../lib/para';
import { yazdir } from '../lib/paylas';

export function AylikRaporSayfasi() {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const [ay, setAy] = useState(ayAnahtari(bugunT));
  const rapor = useMemo(() => aylikRapor(veri, ay, bugunT), [veri, ay, bugunT]);
  const aylar = useMemo(() => sonAylar(bugunT, 6).map((a) => ({ a, r: aylikRapor(veri, a, bugunT) })), [veri, bugunT]);
  const ogr = (id: string) => veri.ogrenciler.find((o) => o.id === id);
  const buAyMi = ay === ayAnahtari(bugunT);
  const ayIsmi = AY_ADLARI[Number(ay.slice(5)) - 1];

  return (
    <>
      <Baslik baslik="Aylık rapor" alt={ayAdi(ay)} geriYolu="/odemeler" />
      <main className="sayfa">
        <div className="hafta-gezgini yazdirma">
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setAy(ayAnahtari(ayEkle(`${ay}-01`, -1)))}>
            <ChevronLeft aria-hidden /> Önceki
          </button>
          <div className="hafta-gezgini__metin" aria-live="polite">{ayAdi(ay)}</div>
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" disabled={buAyMi} onClick={() => setAy(ayAnahtari(ayEkle(`${ay}-01`, 1)))}>
            Sonraki <ChevronRight aria-hidden />
          </button>
        </div>

        <div className="ozet">
          <div className="ozet__kutu">
            <div className="ozet__deger alacak">{tl(rapor.tahsilat)}</div>
            <div className="ozet__etiket">{ayIsmi} ayında alınan ödeme</div>
          </div>
          <div className="ozet__kutu">
            <div className="ozet__deger">{tl(rapor.tahakkuk)}</div>
            <div className="ozet__etiket">{ayIsmi} ayının ders ve koçluk ücreti</div>
          </div>
          <div className="ozet__kutu">
            <div className="ozet__deger">{rapor.dersSayisi} ders</div>
            <div className="ozet__etiket">toplam {toplamSaatYazi(rapor.dersDakika)}</div>
          </div>
          <div className="ozet__kutu">
            <div className="ozet__deger">{rapor.koclukSayisi}</div>
            <div className="ozet__etiket">koçluk görüşmesi</div>
          </div>
        </div>
        {rapor.tahsilat > rapor.tahakkuk + 0.009 && (
          <p className="ipucu" style={{ marginTop: '0.5rem' }}>Alınan ödemenin bir kısmı başka ayların ücreti için (eski borç ya da peşin ödeme).</p>
        )}
        {rapor.iptalSayisi > 0 && <p className="ipucu" style={{ marginTop: '0.5rem' }}>{ayIsmi} ayında {rapor.iptalSayisi} ders yapılmadı (iptal ya da erteleme).</p>}
        {buAyMi && <p className="ipucu" style={{ marginTop: '0.5rem' }}>Bu ay henüz bitmedi; bugüne kadarki dersler sayıldı.</p>}

        <section className="bolum yazdirma" aria-labelledby="grafik-baslik">
          <h2 id="grafik-baslik" style={{ marginBottom: '0.25rem' }}>Son 6 ayda alınan ödemeler</h2>
          <CubukGrafik
            baslik="Son 6 ayda alınan ödemeler"
            veriler={aylar.map(({ a, r }) => ({
              etiket: AY_ADLARI[Number(a.slice(5)) - 1].slice(0, 3),
              uzunEtiket: ayAdi(a),
              deger: r.tahsilat,
              degerYazi: `${tl(r.tahsilat)} alındı, ${r.dersSayisi} ders`,
            }))}
          />
        </section>

        <section className="bolum" aria-labelledby="ogrenci-tablosu">
          <h2 id="ogrenci-tablosu" style={{ marginBottom: '0.5rem' }}>Öğrencilere göre</h2>
          {rapor.ogrenciler.length === 0 ? (
            <p className="ipucu">Bu ay kayıt yok.</p>
          ) : (
            <table className="bilgi-tablosu">
              <thead>
                <tr>
                  <th scope="col" style={{ width: 'auto' }}>Öğrenci</th>
                  <th scope="col" className="sayi" style={{ width: 'auto' }}>Ders</th>
                  <th scope="col" className="sayi" style={{ width: 'auto' }}>Ödenen</th>
                </tr>
              </thead>
              <tbody>
                {rapor.ogrenciler.map((x) => (
                  <tr key={x.ogrenciId}>
                    <td>
                      {ogr(x.ogrenciId)?.ad ?? 'Silinmiş öğrenci'}
                      {x.koclukSayisi > 0 && <div className="ipucu">{x.koclukSayisi} koçluk görüşmesi</div>}
                    </td>
                    <td className="sayi">
                      {x.dersSayisi}
                      <div className="ipucu">{toplamSaatYazi(x.dersDakika)}</div>
                    </td>
                    <td className="sayi alacak">{tl(x.odeme)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <button
          type="button"
          className="dugme dugme--ikincil dugme--tam yazdirma"
          style={{ marginTop: '1.5rem' }}
          onClick={() => yazdir(`Aylık rapor ${ayAdi(ay)}`)}
        >
          <Printer aria-hidden /> Yazdır / PDF olarak kaydet
        </button>
      </main>
    </>
  );
}
