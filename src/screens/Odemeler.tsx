import { useMemo, useState } from 'react';
import { BarChart3, Check, ChevronRight, HandCoins, MessageCircle, Wallet } from 'lucide-react';
import { Baslik, BosDurum } from '../components/Iskelet';
import { BasHarf } from '../components/OgrenciSecici';
import { useYardim } from '../components/Yardim';
import { useDepo } from '../store/depo';
import { aylikRapor, tumHesaplar, sonOdemeYazi } from '../domain/hesap';
import { ayAdi, ayAnahtari, bugun, kisaTarih } from '../lib/tarih';
import { tl } from '../lib/para';
import { git } from '../lib/rota';
import { whatsappLinki } from '../lib/telefon';
import { whatsappAc } from '../lib/paylas';
import { odemeHatirlatmaMesaji } from '../domain/mesajlar';

export function Odemeler() {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const yardim = useYardim('odemeler');
  const [hepsi, setHepsi] = useState(false);
  const hesaplar = useMemo(() => tumHesaplar(veri, bugunT), [veri, bugunT]);
  const buAy = useMemo(() => aylikRapor(veri, ayAnahtari(bugunT), bugunT), [veri, bugunT]);
  const ogr = (id: string) => veri.ogrenciler.find((o) => o.id === id)!;

  const borclu = hesaplar.filter((h) => h.bakiye > 0.009);
  const tamam = hesaplar.filter((h) => h.bakiye <= 0.009);
  const toplamAlacak = borclu.reduce((t, h) => t + h.bakiye, 0);
  const sonOdemeler = [...veri.odemeler].sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, hepsi ? 50 : 5);

  return (
    <>
      <Baslik baslik="Ödemeler" alt={ayAdi(ayAnahtari(bugunT))} onYardim={yardim.ac} />
      <main className="sayfa">
        {veri.ogrenciler.length === 0 ? (
          <BosDurum Simge={Wallet} baslik="Henüz öğrenci yok" metin="Öğrenci ekleyince ödemeleri burada takip edersiniz." />
        ) : (
          <>
            <div className="ozet">
              <div className="ozet__kutu">
                <div className="ozet__deger alacak">{tl(buAy.tahsilat)}</div>
                <div className="ozet__etiket">bu ay alınan</div>
              </div>
              <div className="ozet__kutu">
                <div className={`ozet__deger ${toplamAlacak > 0 ? 'borc' : ''}`}>{tl(toplamAlacak)}</div>
                <div className="ozet__etiket">toplam borç (bütün aylar)</div>
              </div>
            </div>

            <button type="button" className="dugme dugme--ana dugme--tam" style={{ marginTop: '1rem', minHeight: '4rem', fontSize: '1.25rem' }} onClick={() => git('/odeme-al')}>
              <HandCoins aria-hidden /> Ödeme aldım
            </button>

            <section className="bolum" aria-labelledby="bekleyen-baslik">
              <div className="bolum__baslik">
                <h2 id="bekleyen-baslik">Borcu olanlar</h2>
                <span className="ipucu">{borclu.length} öğrenci</span>
              </div>
              {borclu.length === 0 ? (
                <div className="uyari uyari--yesil">
                  <Check aria-hidden />
                  <span>Herkesin hesabı tamam. Bekleyen ödeme yok.</span>
                </div>
              ) : (
                <ul className="liste">
                  {borclu.map((h) => {
                    const o = ogr(h.ogrenciId);
                    const tel = o.veliTelefon || o.telefon;
                    return (
                      <li key={h.ogrenciId}>
                        <button type="button" className="satir-dugme" onClick={() => git(`/ogrenci/${o.id}/hesap`)}>
                          <BasHarf ogrenci={o} />
                          <span className="satir__govde">
                            <span className="satir__ad" style={{ display: 'block' }}>{o.ad}</span>
                            <span className="borc" style={{ display: 'block', fontSize: '1.1875rem' }}>{tl(h.bakiye)} borcu var</span>
                            <span className="satir__alt" style={{ display: 'block' }}>{sonOdemeYazi(h, bugunT)}</span>
                          </span>
                          <ChevronRight aria-hidden className="ok" />
                        </button>
                        <div className="dugme-satiri" style={{ paddingBottom: '0.75rem' }}>
                          <button type="button" className="dugme dugme--sade dugme--kucuk" onClick={() => git(`/odeme-al/${o.id}`)}>
                            <HandCoins aria-hidden /> Ödeme aldım
                          </button>
                          {tel && whatsappLinki(tel, '') ? (
                            <button
                              type="button"
                              className="dugme dugme--whatsapp dugme--kucuk"
                              onClick={() => whatsappAc(whatsappLinki(tel, odemeHatirlatmaMesaji({ ogrenci: o, ogretmen: veri.ayarlar.ogretmenAdi, tutar: h.bakiye }))!)}
                            >
                              <MessageCircle aria-hidden /> Hatırlat
                            </button>
                          ) : (
                            <span />
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {tamam.length > 0 && (
              <section className="bolum" aria-labelledby="tamam-baslik">
                <div className="bolum__baslik">
                  <h2 id="tamam-baslik">Hesabı tamam olanlar</h2>
                  <span className="ipucu">{tamam.length} öğrenci</span>
                </div>
                <ul className="liste">
                  {tamam.map((h) => {
                    const o = ogr(h.ogrenciId);
                    return (
                      <li key={h.ogrenciId}>
                        <button type="button" className="satir-dugme" onClick={() => git(`/ogrenci/${o.id}/hesap`)}>
                          <BasHarf ogrenci={o} />
                          <span className="satir__govde">
                            <span className="satir__ad" style={{ display: 'block' }}>{o.ad}</span>
                            <span className="satir__alt" style={{ display: 'block' }}>
                              {h.bakiye < -0.009 ? `${tl(-h.bakiye)} fazla ödedi` : sonOdemeYazi(h, bugunT)}
                            </span>
                          </span>
                          <span className="rozet rozet--yesil">
                            <Check aria-hidden /> Tamam
                          </span>
                          <ChevronRight aria-hidden className="ok" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {sonOdemeler.length > 0 && (
              <section className="bolum" aria-labelledby="son-odemeler">
                <h2 id="son-odemeler" style={{ marginBottom: '0.5rem' }}>Son alınan ödemeler</h2>
                <table className="bilgi-tablosu">
                  <tbody>
                    {sonOdemeler.map((od) => (
                      <tr key={od.id}>
                        <td>
                          {ogr(od.ogrenciId)?.ad ?? 'Silinmiş öğrenci'}
                          <div className="ipucu">{kisaTarih(od.tarih, bugunT)}, {od.yontem === 'nakit' ? 'nakit' : od.yontem === 'havale' ? 'havale/EFT' : 'diğer'}</div>
                        </td>
                        <td className="sayi alacak">{tl(od.tutar)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {veri.odemeler.length > 5 && (
                  <button type="button" className="dugme dugme--sade dugme--tam" style={{ marginTop: '0.75rem' }} onClick={() => setHepsi(!hepsi)}>
                    {hepsi ? 'Daha az göster' : 'Daha fazla göster'}
                  </button>
                )}
              </section>
            )}

            <button type="button" className="dugme dugme--ikincil dugme--tam" style={{ marginTop: '1.5rem' }} onClick={() => git('/rapor')}>
              <BarChart3 aria-hidden /> Aylık rapor ve kazanç
            </button>
          </>
        )}
      </main>
      {yardim.pencere}
    </>
  );
}
