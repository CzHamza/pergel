import { useRef, useState } from 'react';
import { Check, ListChecks, Trash2, TriangleAlert } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { MetinAlani, Sayac, TarihAlani, ilkHatayaGit } from '../components/Alanlar';
import { KonuSecici } from '../components/KonuSecici';
import { Pencere } from '../components/Pencere';
import { onayIste } from '../components/Onay';
import { islemler, useDepo } from '../store/depo';
import { konuAdi, tumListeler } from '../domain/konular';
import { bolumHatasi, denemeBolumleri, matematikMi, net, netYazi, toplamNet } from '../domain/kocluk';
import type { DenemeBolumu, DenemeTuru } from '../domain/types';
import { bugun } from '../lib/tarih';
import { geri, useGeriTusu } from '../lib/rota';

/** Deneme sonucu girişi: her test için doğru ve yanlış; boş ve net kendiliğinden hesaplanır */
export function DenemeFormu({ ogrenciId, denemeId, tur: turParam }: { ogrenciId: string; denemeId?: string; tur?: string }) {
  const veri = useDepo((s) => s.veri);
  const o = veri.ogrenciler.find((x) => x.id === ogrenciId);
  const mevcut = denemeId ? veri.denemeler.find((d) => d.id === denemeId) : undefined;
  const tur: DenemeTuru = mevcut?.tur ?? (turParam === 'AYT' ? 'AYT' : 'TYT');
  const [ad, setAd] = useState(mevcut?.ad ?? '');
  const [tarih, setTarih] = useState(mevcut?.tarih ?? bugun());
  const [ilkBolumler] = useState<DenemeBolumu[]>(mevcut?.bolumler ?? denemeBolumleri(tur, o?.kocluk?.alan ?? 'SAY'));
  const [bolumler, setBolumler] = useState(ilkBolumler);
  const [yanlisKonular, setYanlisKonular] = useState<string[]>(mevcut?.yanlisKonular ?? []);
  const [konuSecici, setKonuSecici] = useState(false);
  const [soruDuzenle, setSoruDuzenle] = useState(false);
  const [hataGoster, setHataGoster] = useState(false);

  const geriYol = `/kocluk/${ogrenciId}/denemeler/${tur}`;
  const kaydedildi = useRef(false);
  const degisti = ad !== (mevcut?.ad ?? '') || JSON.stringify(bolumler) !== JSON.stringify(ilkBolumler) || yanlisKonular.join() !== (mevcut?.yanlisKonular ?? []).join();

  const vazgec = async () => {
    if (degisti) {
      const evet = await onayIste({
        baslik: 'Yazdıklarınız kaydedilmedi',
        metin: 'Çıkarsanız bu denemeye yazdıklarınız kaybolur.',
        evet: 'Kaydetmeden çık',
        hayir: 'Sayfada kal',
        tehlikeli: true,
      });
      if (!evet) return;
    }
    geri(geriYol);
  };
  useGeriTusu(degisti, () => void vazgec());

  if (!o || (denemeId && !mevcut && !kaydedildi.current)) {
    return (
      <>
        <Baslik baslik={o ? 'Deneme bulunamadı' : 'Öğrenci bulunamadı'} geriYolu={o ? geriYol : '/kocluk'} />
        <main className="sayfa" />
      </>
    );
  }
  const hatalar = bolumler.map(bolumHatasi).filter(Boolean) as string[];
  const toplam = toplamNet({ bolumler });
  const guncelle = (i: number, p: Partial<DenemeBolumu>) => setBolumler((b) => b.map((x, j) => (j === i ? { ...x, ...p } : x)));

  const kaydet = () => {
    if (kaydedildi.current) return;
    if (hatalar.length) {
      setHataGoster(true);
      ilkHatayaGit();
      return;
    }
    kaydedildi.current = true;
    const kayit = { ogrenciId, tarih, ad: ad.trim() || `${tur} denemesi`, tur, bolumler, yanlisKonular: yanlisKonular.length ? yanlisKonular : undefined };
    if (mevcut) islemler.denemeGuncelle(mevcut.id, kayit);
    else islemler.denemeEkle(kayit);
    geri(geriYol);
  };

  return (
    <>
      <Baslik baslik={mevcut ? `${tur} denemesi` : `Yeni ${tur} denemesi`} alt={o.ad} />
      <main className="sayfa sayfa--sekmesiz">
        <div className="form">
          <MetinAlani etiket="Denemenin adı" ipucu="Yayın adı ya da numarası, ör. Özdebir TYT 3" deger={ad} onDegis={setAd} />
          <TarihAlani etiket="Hangi gün çözüldü?" deger={tarih} onDegis={setTarih} hizli="gecmis" />

          <div className="kutu" style={{ position: 'sticky', top: '5.5rem', zIndex: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--mavi-acik)', borderColor: 'transparent' }} aria-live="polite">
            <span>
              Toplam net
              <span className="ipucu" style={{ display: 'block' }}>kendiliğinden hesaplanır</span>
            </span>
            <strong style={{ fontSize: '1.75rem' }}>{netYazi(toplam)}</strong>
          </div>

          {bolumler.map((b, i) => {
            const bos = b.soru - b.dogru - b.yanlis;
            const hata = bolumHatasi(b);
            return (
              <fieldset key={b.ad} className="kutu" style={{ margin: 0 }}>
                <legend style={{ fontWeight: 700, fontSize: '1.25rem', padding: '0 0.375rem' }}>
                  {b.ad} <span style={{ fontWeight: 400, fontSize: '1rem' }}>({b.soru} soru)</span>
                </legend>
                <div className="dugme-satiri">
                  <Sayac etiket="Doğru" deger={b.dogru} onDegis={(v) => guncelle(i, { dogru: v })} enAz={0} enCok={b.soru} />
                  <Sayac etiket="Yanlış" deger={b.yanlis} onDegis={(v) => guncelle(i, { yanlis: v })} enAz={0} enCok={b.soru} />
                </div>
                {soruDuzenle && <Sayac etiket="Soru sayısı" deger={b.soru} onDegis={(v) => guncelle(i, { soru: v })} enAz={1} enCok={200} />}
                <p style={{ marginTop: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                  <span className="ipucu">Boş: {bos >= 0 ? bos : '—'}</span>
                  <span>
                    Net: <strong>{netYazi(net(b))}</strong>
                  </span>
                </p>
                {matematikMi(b) && (
                  <div style={{ marginTop: '0.75rem' }}>
                    {yanlisKonular.length > 0 && (
                      <>
                        <strong>Yanlış yapılan konular</strong>
                        <ul className="konu-listesi" style={{ marginTop: '0.25rem', marginBottom: '0.75rem' }}>
                          {yanlisKonular.map((k) => (
                            <li key={k}>{konuAdi(k)}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setKonuSecici(true)}>
                      <ListChecks aria-hidden /> {yanlisKonular.length ? 'Yanlış konuları değiştir' : 'Yanlış yapılan konuları seç'}
                    </button>
                  </div>
                )}
                {hata && (hataGoster || bos < 0) && (
                  <p className="alan__hata" role="alert">
                    <TriangleAlert aria-hidden size={20} /> {hata}
                  </p>
                )}
              </fieldset>
            );
          })}

          <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => setSoruDuzenle(!soruDuzenle)}>
            {soruDuzenle ? 'Soru sayılarını gizle' : 'Soru sayılarını değiştir (iptal edilen soru varsa)'}
          </button>
          <p className="ipucu">Net = doğru − yanlış ÷ 4. Boş sorular neti etkilemez.</p>

          {mevcut && (
            <button
              type="button"
              className="dugme dugme--tehlike-cizgi dugme--tam"
              onClick={async () => {
                if (await onayIste({ baslik: 'Bu deneme silinsin mi?', metin: `${mevcut.ad}, ${netYazi(toplamNet(mevcut))} net`, evet: 'Evet, sil', tehlikeli: true })) {
                  kaydedildi.current = true;
                  islemler.denemeSil(mevcut.id);
                  geri(geriYol);
                }
              }}
            >
              <Trash2 aria-hidden /> Denemeyi sil
            </button>
          )}
        </div>
      </main>
      <Pencere acik={konuSecici} onKapat={() => setKonuSecici(false)} baslik="Hangi konularda yanlış yaptı?">
        <KonuSecici
          ogrenciId={ogrenciId}
          listeler={tumListeler().filter((l) => l.anahtar === tur.toLowerCase())}
          secili={yanlisKonular}
          onDegis={setYanlisKonular}
          onBitti={() => setKonuSecici(false)}
        />
      </Pencere>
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
