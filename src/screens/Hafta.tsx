import { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, Coffee, Printer, RotateCcw } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { useDepo } from '../store/depo';
import { dersOlaylari, iptalMi, telafiBekleyenler, type DersOlayi } from '../domain/program';
import { aralikYazi, bugun, gunEkle, haftaBasi, kisaTarih, GUN_ADLARI, haftaninGunu, sureYazi, toplamSaatYazi, bitisSaati, AY_ADLARI } from '../lib/tarih';
import { DersPenceresi } from '../components/DersPenceresi';
import { EkDersPenceresi } from '../components/EkDersPenceresi';
import { DurumRozeti } from '../components/DurumRozeti';
import { useYardim } from '../components/Yardim';
import { git } from '../lib/rota';
import { useSimdi } from '../lib/useSimdi';
import { yazdir } from '../lib/paylas';

function haftaYazisi(pazartesi: string): string {
  const pazar = gunEkle(pazartesi, 6);
  const [, m1, g1] = pazartesi.split('-').map(Number);
  const [y2, m2, g2] = pazar.split('-').map(Number);
  if (m1 === m2) return `${g1}–${g2} ${AY_ADLARI[m2 - 1]} ${y2}`;
  return `${g1} ${AY_ADLARI[m1 - 1]} – ${g2} ${AY_ADLARI[m2 - 1]} ${y2}`;
}

export function Hafta() {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun(useSimdi());
  const [pazartesi, setPazartesi] = useState(() => haftaBasi(bugunT));
  const [secili, setSecili] = useState<DersOlayi | null>(null);
  const [ekDers, setEkDers] = useState<{ tarih: string } | null>(null);
  const yardim = useYardim('hafta');

  const olaylar = useMemo(() => dersOlaylari(veri, pazartesi, gunEkle(pazartesi, 6), bugunT), [veri, pazartesi, bugunT]);
  const telafiSayisi = useMemo(() => telafiBekleyenler(veri).length, [veri]);
  const gercek = olaylar.filter((o) => !iptalMi(o));
  const dersDk = gercek.filter((o) => o.tur === 'ders').reduce((t, o) => t + o.sureDk, 0);
  const koclukSayisi = gercek.filter((o) => o.tur === 'kocluk').length;
  const buHafta = pazartesi === haftaBasi(bugunT);
  const ogr = (id: string) => veri.ogrenciler.find((o) => o.id === id);
  const tatiller = veri.tatiller.filter((t) => t.bit >= pazartesi && t.bas <= gunEkle(pazartesi, 6));

  return (
    <>
      <Baslik baslik="Program" alt={buHafta ? 'Bu haftanın programı' : haftaYazisi(pazartesi)} onYardim={yardim.ac} />
      <main className="sayfa">
        <div className="hafta-gezgini yazdirma">
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setPazartesi(gunEkle(pazartesi, -7))}>
            <ChevronLeft aria-hidden /> Önceki
          </button>
          <div className="hafta-gezgini__metin" aria-live="polite">
            {haftaYazisi(pazartesi)}
            {!buHafta && (
              <button type="button" className="dugme dugme--sade dugme--kucuk" style={{ display: 'flex', margin: '0.25rem auto 0' }} onClick={() => setPazartesi(haftaBasi(bugunT))}>
                Bu haftaya dön
              </button>
            )}
          </div>
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setPazartesi(gunEkle(pazartesi, 7))}>
            Sonraki <ChevronRight aria-hidden />
          </button>
        </div>

        <h2 className="yalniz-yazdir">Haftalık ders programı: {haftaYazisi(pazartesi)}</h2>

        <div className="ozet">
          <div className="ozet__kutu">
            <div className="ozet__deger">{gercek.filter((o) => o.tur === 'ders').length} ders</div>
            <div className="ozet__etiket">toplam {toplamSaatYazi(dersDk)}</div>
          </div>
          <div className="ozet__kutu">
            <div className="ozet__deger">{koclukSayisi}</div>
            <div className="ozet__etiket">koçluk görüşmesi</div>
          </div>
        </div>

        {tatiller.map((t) => (
          <div key={t.id} className="uyari uyari--mavi">
            <Coffee aria-hidden />
            <span>
              <span className="uyari__baslik">{t.ad}</span>
              {aralikYazi(t.bas, t.bit, bugunT)}: programdaki dersler yapılmıyor.
            </span>
          </div>
        ))}

        {telafiSayisi > 0 && (
          <button type="button" className="uyari uyari--sari yazdirma" onClick={() => git('/telafi')}>
            <RotateCcw aria-hidden />
            <span>
              <span className="uyari__baslik">Telafisi bekleyen {telafiSayisi} ders var</span>
              Dokunun, telafi günü ayarlayalım.
            </span>
          </button>
        )}

        {Array.from({ length: 7 }, (_, i) => {
          const tarih = gunEkle(pazartesi, i);
          const gunun = olaylar.filter((o) => o.tarih === tarih);
          const bugunMu = tarih === bugunT;
          return (
            <section key={tarih} aria-labelledby={`gun-${tarih}`}>
              <div className={`gun-basligi ${bugunMu ? 'gun-basligi--bugun' : ''}`}>
                <h2 id={`gun-${tarih}`}>
                  {GUN_ADLARI[haftaninGunu(tarih)]}
                  {bugunMu && <span className="gizli"> (bugün)</span>}
                </h2>
                <span className="ipucu">
                  {bugunMu ? 'Bugün · ' : ''}
                  {kisaTarih(tarih, bugunT)}
                </span>
              </div>
              {gunun.length === 0 ? (
                <p className="ipucu" style={{ padding: '0.625rem 0.25rem' }}>
                  Ders yok
                </p>
              ) : (
                gunun.map((o) => {
                  const ogrenci = ogr(o.ogrenciId);
                  const iptal = iptalMi(o);
                  return (
                    <button key={o.anahtar} type="button" className="hafta-ders" onClick={() => setSecili(o)}>
                      <span className="serit" style={{ background: ogrenci?.renk ?? '#999' }} aria-hidden />
                      <span className="hafta-ders__saat" style={{ textDecoration: iptal ? 'line-through' : undefined }}>
                        {o.saat}
                      </span>
                      <span className="satir__govde">
                        <span className="satir__ad" style={{ display: 'block', textDecoration: iptal ? 'line-through' : undefined }}>
                          {ogrenci?.ad}
                        </span>
                        <span className="satir__alt" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem 0.5rem', alignItems: 'center' }}>
                          <span>
                            {o.saat}–{bitisSaati(o.saat, o.sureDk)} · {sureYazi(o.sureDk)}
                          </span>
                          {o.tur === 'kocluk' && <span className="rozet rozet--mavi">Koçluk</span>}
                          {o.kayit?.yerineGectigiDersId && <span className="rozet rozet--turuncu">Telafi</span>}
                          {(o.durum !== 'planli' || tarih < bugunT) && <DurumRozeti olay={o} />}
                        </span>
                      </span>
                      <ChevronRight aria-hidden className="ok yazdirma" />
                    </button>
                  );
                })
              )}
              <button
                type="button"
                className="dugme dugme--sade dugme--kucuk yazdirma"
                style={{ marginTop: '0.375rem' }}
                onClick={() => setEkDers({ tarih })}
              >
                <CalendarPlus aria-hidden /> {GUN_ADLARI[haftaninGunu(tarih)]} için ek ders
              </button>
            </section>
          );
        })}

        <div className="dugme-yigini yazdirma" style={{ marginTop: '2rem' }}>
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git('/bos-saatler')}>
            <Clock aria-hidden /> Boş saatlerim
          </button>
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git('/tatiller')}>
            <Coffee aria-hidden /> Tatil / izin ekle
          </button>
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => yazdir(`Ders programı ${haftaYazisi(pazartesi)}`)}>
            <Printer aria-hidden /> Bu haftayı yazdır
          </button>
          <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => git('/ayarlar/takvim')}>
            Telefon takvimime ekle
          </button>
        </div>
      </main>
      <DersPenceresi olay={secili} onKapat={() => setSecili(null)} />
      <EkDersPenceresi acik={!!ekDers} tarih={ekDers?.tarih} onKapat={() => setEkDers(null)} />
      {yardim.pencere}
    </>
  );
}
