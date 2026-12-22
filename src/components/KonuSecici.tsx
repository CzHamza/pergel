import { useId, useState } from 'react';
import { Check } from 'lucide-react';
import { Secimler } from './Alanlar';
import { useDepo } from '../store/depo';
import { konuAdi, konuAnahtari, konununListesi, listeKisaAdi, type KonuListesi } from '../domain/konular';

function KonuDugmesi({ ad, secili, onDokun }: { ad: string; secili: boolean; onDokun: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={secili} className="secim" onClick={onDokun}>
      {ad}
    </button>
  );
}

/** Konu listesinden bir ya da birkaç konu seçme; üzerinde çalışılan konular en üstte durur */
export function KonuSecici(p: {
  ogrenciId: string;
  listeler: KonuListesi[];
  /** İlk açılacak liste (ör. geçen dersin konusunun listesi) */
  ilkListe?: string;
  secili: string[];
  onDegis: (v: string[]) => void;
  onBitti: () => void;
}) {
  const id = useId();
  const durumlar = useDepo((s) => s.veri.konuDurumlari[p.ogrenciId]) ?? {};
  const [listeAnahtari, setListeAnahtari] = useState(p.ilkListe);
  const liste = p.listeler.find((l) => l.anahtar === listeAnahtari) ?? p.listeler[0];
  if (!liste) return null;

  const dokun = (k: string) => p.onDegis(p.secili.includes(k) ? p.secili.filter((x) => x !== k) : [...p.secili, k]);
  const gruplar = liste.uniteler.map((u) => ({ ad: u.unite, konular: u.konular.map((k) => konuAnahtari(liste.anahtar, u.unite, k)) }));
  // Listede hâlâ bulunan ve "Çalışıyoruz" ya da "Tekrar lazım" denmiş konular
  const suren = gruplar.flatMap((g) => g.konular).filter((k) => durumlar[k] === 'calisiliyor' || durumlar[k] === 'tekrar');

  const grup = (ad: string, konular: string[], i: string) => (
    <div key={i} role="group" aria-labelledby={`${id}-${i}`} style={{ marginTop: '1rem' }}>
      <h3 id={`${id}-${i}`} style={{ marginBottom: '0.5rem' }}>{ad}</h3>
      <div className="secimler secimler--ikili">
        {konular.map((k) => (
          <KonuDugmesi key={k} ad={konuAdi(k)} secili={p.secili.includes(k)} onDokun={() => dokun(k)} />
        ))}
      </div>
    </div>
  );

  return (
    <div>
      {p.listeler.length > 1 && (
        <Secimler
          etiket="Konu listesi"
          etiketGizli
          secenekler={p.listeler.map((l) => ({ deger: l.anahtar, etiket: listeKisaAdi(l) }))}
          deger={liste.anahtar}
          onDegis={setListeAnahtari}
          sutun={p.listeler.length === 2 ? 'ikili' : 'uclu'}
        />
      )}
      <p className="ipucu" style={{ marginTop: '0.75rem' }}>Birden fazla konu seçebilirsiniz.</p>
      {suren.length > 0 && grup('Üzerinde çalıştıklarınız', suren, 'suren')}
      {gruplar.map((g, i) => grup(g.ad, g.konular, String(i)))}
      <div className="secici-alt">
        <button type="button" className="dugme dugme--ana dugme--tam" onClick={p.onBitti}>
          <Check aria-hidden /> {p.secili.length ? `Tamam (${p.secili.length} konu seçili)` : 'Tamam'}
        </button>
      </div>
    </div>
  );
}

/** Seçilen konunun listesi, öğrencinin listeleri arasında yoksa (sınıfı değişmişse) ilk liste açılır */
export const acilacakListe = (listeler: KonuListesi[], anahtarlar: string[] | undefined) =>
  listeler.find((l) => anahtarlar?.some((k) => konununListesi(k) === l.anahtar))?.anahtar;
