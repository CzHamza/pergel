import { useMemo, useState } from 'react';
import { ChevronRight, Search, UserPlus, Users } from 'lucide-react';
import { Baslik, BosDurum } from '../components/Iskelet';
import { BasHarf } from '../components/OgrenciSecici';
import { sinifYazi } from '../domain/ogrenci';
import { useYardim } from '../components/Yardim';
import { useDepo } from '../store/depo';
import { aktifProgram } from '../domain/program';
import { ogrenciHesabi } from '../domain/hesap';
import { bugun, GUN_ADLARI } from '../lib/tarih';
import { git } from '../lib/rota';
import { tl } from '../lib/para';

export function Ogrenciler() {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const yardim = useYardim('ogrenciler');
  const [arama, setArama] = useState('');
  const [ayrilanlar, setAyrilanlar] = useState(false);

  const liste = useMemo(() => {
    const a = arama.trim().toLocaleLowerCase('tr-TR');
    return veri.ogrenciler
      .filter((o) => !a || o.ad.toLocaleLowerCase('tr-TR').includes(a))
      .sort((x, y) => x.ad.localeCompare(y.ad, 'tr'))
      .map((o) => ({ o, h: ogrenciHesabi(veri, o.id, bugunT), program: aktifProgram(veri, o.id, bugunT) }));
  }, [veri, arama, bugunT]);

  const aktif = liste.filter((x) => !x.o.ayrilisTarihi);
  const ayrilan = liste.filter((x) => x.o.ayrilisTarihi);

  const satir = ({ o, h, program }: (typeof liste)[number]) => (
    <li key={o.id}>
      <button type="button" className="satir-dugme" onClick={() => git(`/ogrenci/${o.id}`)}>
        <BasHarf ogrenci={o} />
        <span className="satir__govde">
          <span className="satir__ad" style={{ display: 'block' }}>
            {o.ad}
          </span>
          <span className="satir__alt" style={{ display: 'block' }}>
            {sinifYazi(o)}
            {o.kocluk?.aktif ? ' · Koçluk' : ''}
            {program.length > 0 && !o.ayrilisTarihi && ` · ${program.map((s) => `${GUN_ADLARI[s.gun]} ${s.saat}`).join(', ')}`}
          </span>
          {h.bakiye > 0.009 && (
            <span className="borc" style={{ display: 'block' }}>
              {tl(h.bakiye)} borcu var
            </span>
          )}
        </span>
        <ChevronRight aria-hidden className="ok" />
      </button>
    </li>
  );

  return (
    <>
      <Baslik baslik="Öğrenciler" alt={`${aktif.length} öğrenci`} onYardim={yardim.ac} />
      <main className="sayfa">
        {veri.ogrenciler.length === 0 ? (
          <BosDurum Simge={Users} baslik="Henüz öğrenci yok" metin="İlk öğrencinizi ekleyin. Adım adım soracağım, birkaç dakika sürer." />
        ) : (
          <>
            {veri.ogrenciler.length > 6 && (
              <div className="alan" style={{ marginTop: '1rem' }}>
                <label htmlFor="ogrenci-ara" className="gizli">
                  Öğrenci ara
                </label>
                <div style={{ position: 'relative' }}>
                  <Search aria-hidden style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--murekkep-2)' }} />
                  <input id="ogrenci-ara" className="girdi" style={{ paddingLeft: '3rem' }} placeholder="Ada göre ara" value={arama} onChange={(e) => setArama(e.target.value)} />
                </div>
              </div>
            )}
            <ul className="liste" style={{ marginTop: '1rem' }}>
              {aktif.map(satir)}
            </ul>
            {aktif.length === 0 && arama && <p className="ipucu" style={{ marginTop: '1rem' }}>"{arama}" adında öğrenci bulunamadı.</p>}
          </>
        )}

        <button type="button" className="dugme dugme--ana dugme--tam" style={{ marginTop: '1.5rem' }} onClick={() => git('/ogrenci-ekle')}>
          <UserPlus aria-hidden /> Yeni öğrenci ekle
        </button>

        {ayrilan.length > 0 && (
          <section className="bolum">
            <button type="button" className="dugme dugme--sade dugme--tam" aria-expanded={ayrilanlar} onClick={() => setAyrilanlar(!ayrilanlar)}>
              {ayrilanlar ? 'Ayrılan öğrencileri gizle' : `Ayrılan öğrenciler (${ayrilan.length})`}
            </button>
            {ayrilanlar && <ul className="liste" style={{ marginTop: '0.75rem' }}>{ayrilan.map(satir)}</ul>}
          </section>
        )}
      </main>
      {yardim.pencere}
    </>
  );
}
