import { useState } from 'react';
import { Check, Info, RotateCcw } from 'lucide-react';
import { Pencere } from './Pencere';
import { islemler, useDepo } from '../store/depo';
import { konuAnahtari, KONU_DURUM_ADLARI, listeIlerlemesi, ogrenciListeleri, type KonuListesi } from '../domain/konular';
import type { KonuDurumu, Ogrenci } from '../domain/types';

function DurumIsareti({ durum }: { durum?: KonuDurumu }) {
  if (durum === 'tamam') return <span className="rozet rozet--yesil"><Check aria-hidden /> Bitti</span>;
  if (durum === 'calisiliyor') return <span className="rozet rozet--mavi">Çalışıyoruz</span>;
  if (durum === 'tekrar') return <span className="rozet rozet--turuncu"><RotateCcw aria-hidden /> Tekrar lazım</span>;
  return <span className="rozet rozet--gri">Başlamadık</span>;
}

/** Öğrencinin sınıfına / sınavına göre konu listesi; her konuya dokunup durum seçilir */
export function KonuTakibi({ ogrenci }: { ogrenci: Ogrenci }) {
  const durumlar = useDepo((s) => s.veri.konuDurumlari[ogrenci.id]) ?? {};
  const listeler = ogrenciListeleri(ogrenci);
  const [listeAnahtari, setListeAnahtari] = useState(listeler[0]?.anahtar);
  const [secili, setSecili] = useState<{ liste: KonuListesi; unite: string; konu: string } | null>(null);
  const liste = listeler.find((l) => l.anahtar === listeAnahtari) ?? listeler[0];
  if (!liste) return null;
  const ilerleme = listeIlerlemesi(liste, durumlar);

  return (
    <div>
      {listeler.length > 1 && (
        <div role="radiogroup" aria-label="Konu listesi" className={`secimler ${listeler.length === 3 ? 'secimler--uclu' : 'secimler--ikili'}`} style={{ marginTop: '1rem' }}>
          {listeler.map((l) => (
            <button key={l.anahtar} type="button" role="radio" aria-checked={l.anahtar === liste.anahtar} className="secim" onClick={() => setListeAnahtari(l.anahtar)}>
              {l.anahtar.startsWith('sinif-') ? `${l.anahtar.slice(6)}. sınıf` : l.ad.replace(' Matematik', '')}
            </button>
          ))}
        </div>
      )}
      <div style={{ marginTop: '1rem' }}>
        <strong>{liste.ad}</strong>: {ilerleme.toplam} konudan {ilerleme.tamam} tanesi bitti
        <div className="ilerleme ilerleme--yesil" aria-hidden>
          <span style={{ width: `${ilerleme.toplam ? (ilerleme.tamam / ilerleme.toplam) * 100 : 0}%` }} />
        </div>
        {liste.aciklama && (
          <p className="ipucu" style={{ marginTop: '0.375rem', display: 'flex', gap: '0.375rem' }}>
            <Info aria-hidden size={18} style={{ flexShrink: 0, marginTop: 3 }} /> {liste.aciklama}
          </p>
        )}
      </div>
      {liste.uniteler.map((u) => (
        <section key={u.unite} style={{ marginTop: '1rem' }}>
          <h3 className="gun-basligi" style={{ paddingTop: '0.5rem' }}>{u.unite}</h3>
          <ul className="liste" style={{ borderTop: 0 }}>
            {u.konular.map((k) => {
              const d = durumlar[konuAnahtari(liste.anahtar, u.unite, k)];
              return (
                <li key={k}>
                  <button type="button" className="satir-dugme" style={{ minHeight: 56 }} onClick={() => setSecili({ liste, unite: u.unite, konu: k })}>
                    <span className="satir__govde">{k}</span>
                    <DurumIsareti durum={d} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <Pencere acik={!!secili} onKapat={() => setSecili(null)} baslik={secili?.konu ?? ''} kapatYazisi="Vazgeç">
        {secili && (
          <div className="dugme-yigini">
            <p className="ipucu">{secili.unite}</p>
            {(['calisiliyor', 'tamam', 'tekrar'] as KonuDurumu[]).map((d) => (
              <button
                key={d}
                type="button"
                className={`dugme dugme--tam ${durumlar[konuAnahtari(secili.liste.anahtar, secili.unite, secili.konu)] === d ? 'dugme--ana' : 'dugme--ikincil'}`}
                onClick={() => {
                  islemler.konuDurumuAyarla(ogrenci.id, konuAnahtari(secili.liste.anahtar, secili.unite, secili.konu), d, `${secili.konu}: ${KONU_DURUM_ADLARI[d]}`);
                  setSecili(null);
                }}
              >
                {KONU_DURUM_ADLARI[d]}
              </button>
            ))}
            <button
              type="button"
              className="dugme dugme--sade dugme--tam"
              onClick={() => {
                islemler.konuDurumuAyarla(ogrenci.id, konuAnahtari(secili.liste.anahtar, secili.unite, secili.konu), null, `${secili.konu}: işaret kaldırıldı`);
                setSecili(null);
              }}
            >
              Başlamadık (işareti kaldır)
            </button>
          </div>
        )}
      </Pencere>
    </div>
  );
}
