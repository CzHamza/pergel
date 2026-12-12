import { useMemo } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, Hourglass, Target, UserPlus } from 'lucide-react';
import { Baslik, BosDurum } from '../components/Iskelet';
import { BasHarf } from '../components/OgrenciSecici';
import { useYardim } from '../components/Yardim';
import { useDepo } from '../store/depo';
import { ALAN_ADLARI, haftaninHedefleri, hedefOzeti, koclukOgrencileri, netEgilimi, netYazi, ogrenciDenemeleri } from '../domain/kocluk';
import { bugun, gunFarki, uzunTarih } from '../lib/tarih';
import { git } from '../lib/rota';

export function SinavGeriSayimi() {
  const tarih = useDepo((s) => s.veri.ayarlar.sinavTarihi);
  if (!tarih) return null;
  const kalan = gunFarki(bugun(), tarih);
  if (kalan < 0) return null;
  return (
    <div className="kutu" style={{ display: 'flex', gap: '0.875rem', alignItems: 'center', marginTop: '1rem', borderColor: 'var(--mavi)' }}>
      <Hourglass aria-hidden size={36} color="var(--mavi)" />
      <div>
        <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{kalan === 0 ? 'Sınav bugün!' : `YKS'ye ${kalan} gün kaldı`}</div>
        <div className="ipucu">TYT: {uzunTarih(tarih, true)}</div>
      </div>
    </div>
  );
}

export function Kocluk() {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const yardim = useYardim('kocluk');
  const ogrenciler = useMemo(() => koclukOgrencileri(veri), [veri]);

  return (
    <>
      <Baslik baslik="Koçluk" alt={ogrenciler.length ? `${ogrenciler.length} öğrenci` : undefined} onYardim={yardim.ac} />
      <main className="sayfa">
        <SinavGeriSayimi />
        {ogrenciler.length === 0 ? (
          <BosDurum
            Simge={Target}
            baslik="Koçluk öğrencisi yok"
            metin="Bir öğrenciye koçluk yapıyorsanız, öğrencinin sayfasında &quot;Bilgileri düzenle&quot; → &quot;Koçluk&quot; bölümünde Evet'i seçin."
          >
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git('/ogrenciler')}>
              <UserPlus aria-hidden /> Öğrencilere git
            </button>
          </BosDurum>
        ) : (
          <ul className="liste" style={{ marginTop: '1rem' }}>
            {ogrenciler.map((o) => {
              const tyt = netEgilimi(ogrenciDenemeleri(veri, o.id, 'TYT'));
              const ayt = netEgilimi(ogrenciDenemeleri(veri, o.id, 'AYT'));
              const hedef = hedefOzeti(haftaninHedefleri(veri, o.id, bugunT));
              return (
                <li key={o.id}>
                  <button type="button" className="satir-dugme" onClick={() => git(`/kocluk/${o.id}`)} style={{ alignItems: 'flex-start' }}>
                    <BasHarf ogrenci={o} />
                    <span className="satir__govde">
                      <span className="satir__ad" style={{ display: 'block' }}>{o.ad}</span>
                      <span className="satir__alt" style={{ display: 'block' }}>
                        {ALAN_ADLARI[o.kocluk!.alan]}
                        {o.kocluk?.hedef ? ` · Hedef: ${o.kocluk.hedef}` : ''}
                      </span>
                      <span style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginTop: '0.375rem' }}>
                        {tyt.son !== undefined && <NetRozeti tur="TYT" son={tyt.son} fark={tyt.fark} />}
                        {ayt.son !== undefined && <NetRozeti tur="AYT" son={ayt.son} fark={ayt.fark} />}
                        {tyt.son === undefined && ayt.son === undefined && <span className="rozet rozet--gri">Henüz deneme yok</span>}
                        {hedef.toplam > 0 && (
                          <span className={`rozet ${hedef.tamam === hedef.toplam ? 'rozet--yesil' : 'rozet--gri'}`}>
                            Bu hafta {hedef.tamam}/{hedef.toplam} görev
                          </span>
                        )}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="ok" style={{ alignSelf: 'center' }} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      {yardim.pencere}
    </>
  );
}

export function NetRozeti({ tur, son, fark }: { tur: string; son: number; fark?: number }) {
  return (
    <span className={`rozet rozet--uzun ${fark === undefined || fark === 0 ? 'rozet--mavi' : fark > 0 ? 'rozet--yesil' : 'rozet--kirmizi'}`}>
      {tur} {netYazi(son)} net
      {fark !== undefined && fark !== 0 && (
        <>
          {', '}
          {fark > 0 ? <ArrowUp aria-hidden /> : <ArrowDown aria-hidden />}
          öncekinden {netYazi(Math.abs(fark))} {fark > 0 ? 'fazla' : 'az'}
        </>
      )}
    </span>
  );
}
