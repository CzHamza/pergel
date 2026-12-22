import { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, Coffee, Printer, RotateCcw } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { useDepo } from '../store/depo';
import { dersOlaylari, iptalMi, telafiBekleyenler, type DersOlayi } from '../domain/program';
import { aralikYazi, bugun, gunEkle, haftaBasi, kisaTarih, GUN_ADLARI, haftaninGunu, toplamSaatYazi, bitisSaati, AY_ADLARI } from '../lib/tarih';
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
  const [ekDers, setEkDers] = useState(false);
  const yardim = useYardim('hafta');

  const olaylar = useMemo(() => dersOlaylari(veri, pazartesi, gunEkle(pazartesi, 6), bugunT), [veri, pazartesi, bugunT]);
  const telafiSayisi = useMemo(() => telafiBekleyenler(veri).length, [veri]);
  const gercek = olaylar.filter((o) => !iptalMi(o));
  const dersDk = gercek.filter((o) => o.tur === 'ders').reduce((t, o) => t + o.sureDk, 0);
  const koclukSayisi = gercek.filter((o) => o.tur === 'kocluk').length;
  const dersSayisi = gercek.length - koclukSayisi;
  const buPazartesi = haftaBasi(bugunT);
  const buHafta = pazartesi === buPazartesi;
  const haftaAdi = buHafta ? 'Bu hafta: ' : pazartesi === gunEkle(buPazartesi, 7) ? 'Gelecek hafta: ' : pazartesi === gunEkle(buPazartesi, -7) ? 'Geçen hafta: ' : '';
  const ogr = (id: string) => veri.ogrenciler.find((o) => o.id === id);
  const tatiller = veri.tatiller.filter((t) => t.bit >= pazartesi && t.bas <= gunEkle(pazartesi, 6));

  return (
    <>
      <Baslik baslik="Program" alt={<span aria-live="polite">{haftaAdi}{haftaYazisi(pazartesi)}</span>} onYardim={yardim.ac} />
      <main className="sayfa">
        <div className="hafta-gezgini hafta-gezgini--ikili yazdirma">
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setPazartesi(gunEkle(pazartesi, -7))}>
            <ChevronLeft aria-hidden /> Önceki hafta
          </button>
          <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setPazartesi(gunEkle(pazartesi, 7))}>
            Sonraki hafta <ChevronRight aria-hidden />
          </button>
        </div>
        {!buHafta && (
          <button type="button" className="dugme dugme--sade dugme--kucuk dugme--tam yazdirma" style={{ marginTop: '0.5rem' }} onClick={() => setPazartesi(buPazartesi)}>
            Bu haftaya dön
          </button>
        )}

        <p className="hafta-ozeti">
          <strong>{dersSayisi} ders</strong>, toplam {toplamSaatYazi(dersDk)}
          {koclukSayisi > 0 && <> ve <strong>{koclukSayisi} koçluk</strong></>}
        </p>

        {tatiller.map((t) => (
          <div key={t.id} className="uyari uyari--mavi">
            <Coffee aria-hidden />
            <span>
              <span className="uyari__baslik">{t.ad}</span>
              {aralikYazi(t.bas, t.bit, bugunT)}: programdaki dersler yapılmıyor.
            </span>
          </div>
        ))}

        {olaylar.length > 0 && <p className="ipucu yazdirma" style={{ marginTop: '0.5rem' }}>İptal / erteleme için derse dokunun.</p>}

        <div className="hafta">
          {Array.from({ length: 7 }, (_, i) => {
            const tarih = gunEkle(pazartesi, i);
            const gunun = olaylar.filter((o) => o.tarih === tarih);
            const bugunMu = tarih === bugunT;
            return (
              <section key={tarih} className={`hafta-gun ${bugunMu ? 'hafta-gun--bugun' : ''}`} aria-labelledby={`gun-${tarih}`}>
                <div className="hafta-gun__ad">
                  <h2 id={`gun-${tarih}`}>{GUN_ADLARI[haftaninGunu(tarih)]}</h2>
                  <span className="hafta-gun__tarih">{kisaTarih(tarih, tarih)}</span>
                  {bugunMu && <span className="siradaki-etiketi">Bugün</span>}
                </div>
                <div className="hafta-gun__dersler">
                  {gunun.length === 0 && <p className="hafta-gun__bos">Ders yok</p>}
                  {gunun.map((o) => {
                    const ogrenci = ogr(o.ogrenciId);
                    const telafiMi = !!o.kayit?.yerineGectigiDersId;
                    const durumGoster = o.durum !== 'planli' || tarih < bugunT;
                    return (
                      <button key={o.anahtar} type="button" className={`hafta-ders ${iptalMi(o) ? 'hafta-ders--iptal' : ''}`} onClick={() => setSecili(o)}>
                        <span className="serit" style={{ background: ogrenci?.renk ?? '#999' }} aria-hidden />
                        <span className="hafta-ders__saat">
                          {o.saat}
                          <span className="hafta-ders__bitis">
                            <span aria-hidden>–</span>
                            <span className="gizli"> ile </span>
                            {bitisSaati(o.saat, o.sureDk)}
                          </span>
                        </span>
                        <span className="satir__govde">
                          <span className="hafta-ders__ad">{ogrenci?.ad}</span>
                          {(o.tur === 'kocluk' || telafiMi || durumGoster) && (
                            <span className="hafta-ders__rozetler">
                              {o.tur === 'kocluk' && <span className="rozet rozet--mavi">Koçluk</span>}
                              {telafiMi && <span className="rozet rozet--turuncu">Telafi</span>}
                              {/* Tablo kısa kalsın: "Yapıldı sayıldı" ayrımı dersin penceresinde yazar */}
                              {durumGoster && <DurumRozeti olay={{ ...o, otomatik: false }} />}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {telafiSayisi > 0 && (
          <button type="button" className="uyari uyari--sari yazdirma" onClick={() => git('/telafi')}>
            <RotateCcw aria-hidden />
            <span>
              <span className="uyari__baslik">Telafisi bekleyen {telafiSayisi} ders var</span>
              Dokunun, telafi günü ayarlayalım.
            </span>
          </button>
        )}

        <div className="dugme-yigini yazdirma" style={{ marginTop: '1.5rem' }}>
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setEkDers(true)}>
            <CalendarPlus aria-hidden /> Ek ders ekle
          </button>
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
      <EkDersPenceresi acik={ekDers} tarih={buHafta ? bugunT : pazartesi} onKapat={() => setEkDers(false)} />
      {yardim.pencere}
    </>
  );
}
