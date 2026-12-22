import { useMemo, useState } from 'react';
import { HandCoins, MessageCircle, Pencil, Printer } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { OdemePenceresi } from '../components/OdemePenceresi';
import { iletisim } from '../domain/ogrenci';
import { useDepo } from '../store/depo';
import { ogrenciHesabi } from '../domain/hesap';
import { dersOlaylari } from '../domain/program';
import { ayAdi, ayAnahtari, bugun, kisaTarih, toplamSaatYazi } from '../lib/tarih';
import { tl } from '../lib/para';
import { git } from '../lib/rota';
import { whatsappLinki } from '../lib/telefon';
import { whatsappAc, yazdir } from '../lib/paylas';
import { hesapOzetiMesaji } from '../domain/mesajlar';
import { adinin } from '../lib/turkce';

/** "Bu borç nasıl oluştu?" sorusunun cevabı: tarih sırasıyla borç ve ödemeler, yürüyen bakiye */
export function HesapDokumu({ id }: { id: string }) {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const [duzenlenen, setDuzenlenen] = useState<string | null>(null);
  const o = veri.ogrenciler.find((x) => x.id === id);
  const h = useMemo(() => (o ? ogrenciHesabi(veri, o.id, bugunT) : null), [veri, o, bugunT]);

  if (!o || !h) {
    return (
      <>
        <Baslik baslik="Hesap dökümü" geriYolu="/odemeler" />
        <main className="sayfa"><p>Öğrenci bulunamadı.</p></main>
      </>
    );
  }

  let bakiye = 0;
  const satirlar = h.satirlar.map((s) => {
    bakiye += s.borc - s.alacak;
    return { ...s, bakiye };
  });

  const buAy = ayAnahtari(bugunT);
  const buAyDersleri = dersOlaylari(veri, `${buAy}-01`, bugunT, bugunT).filter((d) => d.ogrenciId === o.id && d.tur === 'ders' && d.durum === 'yapildi');
  const kisi = iletisim(o);

  const mesaj = () =>
    hesapOzetiMesaji({
      ogrenci: o,
      ogretmen: veri.ayarlar.ogretmenAdi,
      ayAdi: ayAdi(buAy).split(' ')[0],
      dersSayisi: buAyDersleri.length,
      saatYazi: toplamSaatYazi(buAyDersleri.reduce((t, d) => t + d.sureDk, 0)),
      tarihler: buAyDersleri.map((d) => kisaTarih(d.tarih, bugunT)),
      bakiye: h.bakiye,
    });

  return (
    <>
      <Baslik baslik="Hesap dökümü" alt={o.ad} geriYolu={`/ogrenci/${o.id}`} />
      <main className="sayfa">
        <div className="ozet">
          <div className="ozet__kutu">
            <div className="ozet__deger">{tl(h.toplamTahakkuk)}</div>
            <div className="ozet__etiket">toplam ücret</div>
          </div>
          <div className="ozet__kutu">
            <div className="ozet__deger alacak">{tl(h.toplamOdeme)}</div>
            <div className="ozet__etiket">toplam ödenen</div>
          </div>
          <div className="ozet__kutu ozet__kutu--tam">
            <div className={`ozet__deger ${h.bakiye > 0.009 ? 'borc' : 'alacak'}`}>
              {h.bakiye > 0.009 ? `${tl(h.bakiye)} borcu var` : h.bakiye < -0.009 ? `${tl(-h.bakiye)} fazla ödendi` : 'Hesap tamam'}
            </div>
          </div>
        </div>

        <h2 className="yalniz-yazdir" style={{ marginTop: '1rem' }}>
          {adinin(o.ad)} hesap dökümü ({kisaTarih(bugunT)})
        </h2>

        <section className="bolum" aria-labelledby="dokum-baslik">
          <h2 id="dokum-baslik" style={{ marginBottom: '0.5rem' }}>Kalem kalem</h2>
          {satirlar.length === 0 ? (
            <p className="ipucu">Henüz ücret ya da ödeme yok.</p>
          ) : (
            <table className="bilgi-tablosu">
              <thead>
                <tr>
                  <th scope="col" style={{ width: 'auto' }}>Tarih ve açıklama</th>
                  <th scope="col" className="sayi" style={{ width: 'auto' }}>Tutar</th>
                  <th scope="col" className="sayi" style={{ width: 'auto' }}>Kalan borç</th>
                </tr>
              </thead>
              <tbody>
                {satirlar.map((s, i) => (
                  <tr key={i}>
                    <td>
                      {s.aciklama}
                      <div className="ipucu">{kisaTarih(s.tarih, bugunT)}</div>
                      {s.odemeId && (
                        <button type="button" className="dugme dugme--sade dugme--kucuk yazdirma" style={{ marginTop: '0.375rem' }} onClick={() => setDuzenlenen(s.odemeId!)} aria-label={`${kisaTarih(s.tarih, bugunT)} tarihli ${tl(s.alacak)} ödemeyi düzelt`}>
                          <Pencil aria-hidden /> Düzelt
                        </button>
                      )}
                    </td>
                    <td className={`sayi ${s.alacak ? 'alacak' : ''}`}>{tl(s.alacak || s.borc)}</td>
                    <td className={`sayi ${s.bakiye > 0.009 ? 'borc' : ''}`}>{tl(s.bakiye)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="ipucu" style={{ marginTop: '0.5rem' }}>
            Yeşil tutarlar alınan ödemelerdir. "Kalan borç" o tarihe kadar ödenmemiş toplam tutardır.
          </p>
        </section>

        <div className="dugme-yigini yazdirma" style={{ marginTop: '1.5rem' }}>
          <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => git(`/odeme-al/${o.id}`)}>
            <HandCoins aria-hidden /> Ödeme aldım
          </button>
          {kisi && (
            <button type="button" className="dugme dugme--whatsapp dugme--tam" onClick={() => whatsappAc(whatsappLinki(kisi.telefon, mesaj())!)}>
              <MessageCircle aria-hidden /> Bu ayın özetini {kisi.kimeYazi.toLocaleLowerCase('tr-TR')} gönder
            </button>
          )}
          <button
            type="button"
            className="dugme dugme--ikincil dugme--tam"
            onClick={() => yazdir(`${o.ad} hesap dökümü ${bugunT}`)}
          >
            <Printer aria-hidden /> Yazdır / PDF olarak kaydet
          </button>
        </div>
      </main>
      <OdemePenceresi odemeId={duzenlenen} onKapat={() => setDuzenlenen(null)} />
    </>
  );
}
