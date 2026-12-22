import { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  CalendarPlus,
  ChevronRight,
  FileText,
  HandCoins,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react';
import { Baslik, BosDurum } from '../components/Iskelet';
import { iletisim, sinifYazi } from '../domain/ogrenci';
import { konuYazi, ODEV_DURUM_ADLARI } from '../domain/dersNotu';
import { ayrilincaKapananSaatler } from '../domain/donemler';
import { useYardim } from '../components/Yardim';
import { onayIste, secimIste } from '../components/Onay';
import { DersPenceresi } from '../components/DersPenceresi';
import { EkDersPenceresi } from '../components/EkDersPenceresi';
import { DurumRozeti } from '../components/DurumRozeti';
import { ProgramSatiriPenceresi } from '../components/ProgramSatiriPenceresi';
import { islemler, useDepo } from '../store/depo';
import { aktifProgram, dersOlaylari, type DersOlayi } from '../domain/program';
import { ogrenciHesabi, sonOdemeYazi } from '../domain/hesap';
import type { ProgramSatiri } from '../domain/types';
import { bugun, gunEkle, GUN_ADLARI, goreceliGun, kisaTarih, sureYazi } from '../lib/tarih';
import { tl } from '../lib/para';
import { aramaLinki, telefonGoster, whatsappLinki } from '../lib/telefon';
import { whatsappAc } from '../lib/paylas';
import { git } from '../lib/rota';
import { odemeHatirlatmaMesaji } from '../domain/mesajlar';
import { adinin } from '../lib/turkce';

const UCRET_YAZI = { saatlik: 'saatlik', ders_basi: 'ders başı', aylik: 'aylık', paket: 'paket' } as const;

export function OgrenciDetay({ id }: { id: string }) {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const yardim = useYardim('ogrenci');
  const [secili, setSecili] = useState<DersOlayi | null>(null);
  const [ekDers, setEkDers] = useState(false);
  const [satir, setSatir] = useState<ProgramSatiri | 'yeni' | null>(null);
  const [tumDersler, setTumDersler] = useState(false);

  const o = veri.ogrenciler.find((x) => x.id === id);
  const h = useMemo(() => (o ? ogrenciHesabi(veri, o.id, bugunT) : null), [veri, o, bugunT]);
  const program = o ? aktifProgram(veri, o.id, bugunT) : [];
  const dersler = useMemo(() => {
    if (!o) return [];
    const bas = gunEkle(bugunT, -120);
    return dersOlaylari(veri, bas < o.baslangic ? bas : o.baslangic, gunEkle(bugunT, 14), bugunT)
      .filter((d) => d.ogrenciId === o.id)
      .reverse();
  }, [veri, o, bugunT]);

  if (!o || !h) {
    return (
      <>
        <Baslik baslik="Öğrenci bulunamadı" geriYolu="/ogrenciler" />
        <main className="sayfa">
          <BosDurum Simge={Archive} baslik="Bu öğrenci silinmiş olabilir" metin="Öğrenciler listesine dönün." />
        </main>
      </>
    );
  }

  const veliTel = o.veliTelefon;
  const kisi = iletisim(o);

  const geriDondu = async () => {
    const saatler = ayrilincaKapananSaatler(veri, o.id);
    let saatleriAc: boolean | null = false;
    if (saatler.length) {
      saatleriAc = await secimIste({
        baslik: 'Ders saatleri aynı mı?',
        metin: `Ayrılmadan önceki saatleri: ${saatler.map((s) => `${GUN_ADLARI[s.gun]} ${s.saat}`).join(', ')}. Bugünden itibaren yeniden başlasın mı?`,
        evet: 'Evet, aynı saatlerde',
        hayir: 'Hayır, saatleri sonra gireceğim',
      });
      if (saatleriAc === null) return;
    }
    islemler.ogrenciGeriDondu(o.id, saatleriAc);
  };

  const calismayiBitir = async () => {
    const evet = await onayIste({
      baslik: `${o.ad} ile çalışmayı bitiriyor musunuz?`,
      metin: `Bundan sonraki dersleri programdan kalkar ve yeni ücret yazılmaz. Geçmiş dersleri ve ödemeleri silinmez.${h.bakiye > 0.009 ? ` ${tl(h.bakiye)} borcu Ödeme sayfasında görünmeye devam eder.` : ''} Geri dönerse yeniden başlatabilirsiniz.`,
      evet: 'Evet, bitir',
    });
    if (!evet) return;
    // Bugünkü ders programda kalırsa gün bitince "yapıldı" sayılıp borca yazılırdı
    const bugunku = dersler.filter((d) => d.tarih === bugunT && d.durum === 'planli').reverse();
    let sonDersBugun: boolean | null = true;
    if (bugunku.length) {
      sonDersBugun = await secimIste({
        baslik: 'Bugünkü ders yapılacak mı?',
        metin: `Bugün saat ${bugunku.map((d) => d.saat).join(' ve ')} için programda ders görünüyor.`,
        evet: 'Evet, bugün son dersimiz',
        hayir: 'Hayır, bugünkü ders de iptal',
      });
      if (sonDersBugun === null) return;
    }
    islemler.ogrenciAyrildi(o.id, bugunT, sonDersBugun ? [] : bugunku);
  };
  const gelecek = dersler.filter((d) => d.tarih >= bugunT).reverse().slice(0, 3);
  const gecmis = dersler.filter((d) => d.tarih < bugunT);
  const gosterilenGecmis = tumDersler ? gecmis : gecmis.slice(0, 6);

  return (
    <>
      <Baslik baslik={o.ad} alt={`${sinifYazi(o)}${o.okul ? `, ${o.okul}` : ''}`} geriYolu="/ogrenciler" onYardim={yardim.ac} />
      <main className="sayfa">
        {o.ayrilisTarihi && (
          <div className="uyari uyari--mavi">
            <Archive aria-hidden />
            <span>
              <span className="uyari__baslik">{kisaTarih(o.ayrilisTarihi, bugunT)} tarihinde ayrıldı</span>
              Haftalık dersleri programdan kalktı. Geçmiş dersleri ve ödemeleri saklanıyor.
            </span>
          </div>
        )}

        {/* İletişim */}
        {(veliTel || o.telefon) && (
          <section className="bolum" aria-labelledby="iletisim">
            <h2 id="iletisim" className="gizli">İletişim</h2>
            <div className="dugme-satiri">
              {veliTel && aramaLinki(veliTel) && (
                <a className="dugme dugme--ikincil" href={aramaLinki(veliTel)!}>
                  <Phone aria-hidden /> Veliyi ara
                </a>
              )}
              {veliTel && whatsappLinki(veliTel, '') && (
                <button type="button" className="dugme dugme--whatsapp" onClick={() => whatsappAc(whatsappLinki(veliTel, '')!)}>
                  <MessageCircle aria-hidden /> Veliye yaz
                </button>
              )}
              {o.telefon && aramaLinki(o.telefon) && (
                <a className="dugme dugme--ikincil" href={aramaLinki(o.telefon)!}>
                  <Phone aria-hidden /> Öğrenciyi ara
                </a>
              )}
              {o.telefon && whatsappLinki(o.telefon, '') && (
                <button type="button" className="dugme dugme--whatsapp" onClick={() => whatsappAc(whatsappLinki(o.telefon, '')!)}>
                  <MessageCircle aria-hidden /> Öğrenciye yaz
                </button>
              )}
            </div>
            <p className="ipucu" style={{ marginTop: '0.5rem' }}>
              {[o.veliAdi && `Veli: ${o.veliAdi}`, veliTel && telefonGoster(veliTel), o.telefon && `Öğrenci: ${telefonGoster(o.telefon)}`].filter(Boolean).join(' · ')}
            </p>
          </section>
        )}

        {/* Hesap */}
        <section className="bolum" aria-labelledby="hesap-baslik">
          <div className="bolum__baslik">
            <h2 id="hesap-baslik">Ödeme durumu</h2>
            <span className="ipucu">
              {tl(o.ucret.tutar)} {UCRET_YAZI[o.ucret.tip]}
            </span>
          </div>
          <div className="kutu">
            {h.bakiye > 0.009 ? (
              <p style={{ fontSize: '1.375rem' }}>
                <span className="borc">{tl(h.bakiye)}</span> borcu var
              </p>
            ) : h.bakiye < -0.009 ? (
              <p style={{ fontSize: '1.375rem' }}>
                <span className="alacak">{tl(-h.bakiye)}</span> fazla ödedi (sonraki derslerden düşülür)
              </p>
            ) : (
              <p style={{ fontSize: '1.375rem' }}>
                <span className="alacak">Hesap tamam</span>, borcu yok
              </p>
            )}
            {h.paket && (
              <p className="ipucu" style={{ marginTop: '0.25rem' }}>
                Paket: {h.paket.boyut} dersten {h.paket.kullanilan} tanesi yapıldı, {h.paket.kalan} ders kaldı.
              </p>
            )}
            <p className="ipucu">{sonOdemeYazi(h, bugunT)}</p>
            <div className="dugme-yigini" style={{ marginTop: '0.875rem' }}>
              <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => git(`/odeme-al/${o.id}`)}>
                <HandCoins aria-hidden /> Ödeme aldım
              </button>
              <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git(`/ogrenci/${o.id}/hesap`)}>
                <FileText aria-hidden /> Hesap dökümü
              </button>
              {h.bakiye > 0.009 && kisi && (
                <button
                  type="button"
                  className="dugme dugme--whatsapp dugme--tam"
                  onClick={() => whatsappAc(whatsappLinki(kisi.telefon, odemeHatirlatmaMesaji({ ogrenci: o, ogretmen: veri.ayarlar.ogretmenAdi, tutar: h.bakiye }))!)}
                >
                  <MessageCircle aria-hidden /> Nazikçe ödeme hatırlat
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Ders saatleri */}
        <section className="bolum" aria-labelledby="saatler-baslik">
          <div className="bolum__baslik">
            <h2 id="saatler-baslik">Ders saatleri</h2>
            <span className="ipucu">her hafta</span>
          </div>
          {program.length === 0 ? (
            <p className="ipucu">Haftalık ders saati yok.</p>
          ) : (
            <ul className="liste">
              {program.map((s) => (
                <li key={s.id}>
                  <button type="button" className="satir-dugme" onClick={() => setSatir(s)} disabled={!!o.ayrilisTarihi}>
                    <span className="satir__govde">
                      <span className="satir__ad" style={{ display: 'block' }}>
                        {GUN_ADLARI[s.gun]} {s.saat}
                      </span>
                      <span className="satir__alt" style={{ display: 'block' }}>
                        {sureYazi(s.sureDk)}
                        {s.tur === 'kocluk' ? ' · Koçluk görüşmesi' : ''}
                        {s.baslangic > bugunT ? ` · ${kisaTarih(s.baslangic, bugunT)} tarihinden itibaren` : ''}
                        {s.bitis ? ` · ${kisaTarih(s.bitis, bugunT)} tarihine kadar` : ''}
                      </span>
                    </span>
                    <span className="ipucu">Değiştir</span>
                    <ChevronRight aria-hidden className="ok" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!o.ayrilisTarihi && (
            <div className="dugme-yigini" style={{ marginTop: '0.75rem' }}>
              <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => setSatir('yeni')}>
                <Plus aria-hidden /> Haftalık ders saati ekle
              </button>
              <button type="button" className="dugme dugme--sade dugme--tam" onClick={() => setEkDers(true)}>
                <CalendarPlus aria-hidden /> Tek seferlik ek ders ekle
              </button>
            </div>
          )}
        </section>

        {/* Koçluk ve konular */}
        <section className="bolum">
          <div className="dugme-yigini">
            {o.kocluk?.aktif && (
              <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git(`/kocluk/${o.id}`)}>
                <Target aria-hidden /> Koçluk sayfası
              </button>
            )}
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git(`/ogrenci/${o.id}/konular`)}>
              <BookOpen aria-hidden /> Konu takibi
            </button>
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git(`/ogrenci/${o.id}/gelisim`)}>
              <FileText aria-hidden /> Aylık gelişim raporu
            </button>
          </div>
        </section>

        {/* Dersler */}
        {gelecek.length > 0 && (
          <section className="bolum" aria-labelledby="gelecek-baslik">
            <h2 id="gelecek-baslik" style={{ marginBottom: '0.5rem' }}>
              Sıradaki dersler
            </h2>
            <ul className="liste">
              {gelecek.map((d) => (
                <li key={d.anahtar}>
                  <button type="button" className="satir-dugme" onClick={() => setSecili(d)}>
                    <span className="satir__govde">
                      <span className="satir__ad" style={{ display: 'block' }}>
                        {goreceliGun(d.tarih, bugunT)} {d.saat}
                      </span>
                      <span className="satir__alt" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {sureYazi(d.sureDk)}
                        {d.durum !== 'planli' && <DurumRozeti olay={d} />}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="ok" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="bolum" aria-labelledby="gecmis-baslik">
          <h2 id="gecmis-baslik" style={{ marginBottom: '0.5rem' }}>
            Geçmiş dersler
          </h2>
          {gecmis.length === 0 ? (
            <p className="ipucu">Henüz geçmiş ders yok.</p>
          ) : (
            <ul className="liste">
              {gosterilenGecmis.map((d) => (
                <li key={d.anahtar}>
                  <button type="button" className="satir-dugme" onClick={() => setSecili(d)}>
                    <span className="satir__govde">
                      <span className="satir__ad" style={{ display: 'block' }}>
                        {kisaTarih(d.tarih, bugunT)} {d.saat}
                      </span>
                      <span className="satir__alt" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <DurumRozeti olay={d} />
                        {konuYazi(d.kayit) && <span>{konuYazi(d.kayit)}</span>}
                      </span>
                      {d.kayit?.odev && <span className="satir__alt" style={{ display: 'block' }}>Ödev: {d.kayit.odev}{d.kayit.odevDurumu ? ` (${ODEV_DURUM_ADLARI[d.kayit.odevDurumu].toLocaleLowerCase('tr-TR')})` : ''}</span>}
                    </span>
                    <ChevronRight aria-hidden className="ok" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {gecmis.length > 6 && (
            <button type="button" className="dugme dugme--sade dugme--tam" style={{ marginTop: '0.75rem' }} onClick={() => setTumDersler(!tumDersler)}>
              {tumDersler ? 'Daha az göster' : `Bütün geçmiş dersleri göster (${gecmis.length})`}
            </button>
          )}
        </section>

        {o.notlar && (
          <section className="bolum">
            <h2 style={{ marginBottom: '0.5rem' }}>Notlar</h2>
            <p className="not-kutusu" style={{ whiteSpace: 'pre-wrap' }}>{o.notlar}</p>
          </section>
        )}

        <hr className="ayrac" />
        <div className="dugme-yigini">
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git(`/ogrenci/${o.id}/duzenle`)}>
            <Pencil aria-hidden /> Bilgileri düzenle
          </button>
          {!o.ayrilisTarihi ? (
            <>
              <button type="button" className="dugme dugme--tehlike-cizgi dugme--tam" onClick={calismayiBitir}>
                <Archive aria-hidden /> Bu öğrenciyle çalışmayı bitir
              </button>
              <p className="ipucu">Öğrenci dersi tamamen bıraktıysa dokunun. Yalnızca bir ders olmayacaksa o derse dokunup iptal edin.</p>
            </>
          ) : (
            <>
              <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={geriDondu}>
                <RotateCcw aria-hidden /> Öğrenci geri döndü
              </button>
              <button
                type="button"
                className="dugme dugme--tehlike-cizgi dugme--tam"
                style={{ marginTop: '1.5rem' }}
                onClick={async () => {
                  const evet = await onayIste({
                    baslik: `${adinin(o.ad)} bütün bilgileri silinsin mi?`,
                    metin: 'Dersleri, ödemeleri ve koçluk kayıtları tamamen silinir. Bu işlem yalnızca hemen ardından "Geri al" ile geri alınabilir.',
                    evet: 'Evet, tamamen sil',
                    tehlikeli: true,
                  });
                  if (evet) {
                    islemler.ogrenciSil(o.id);
                    git('/ogrenciler', { degistir: true });
                  }
                }}
              >
                <Trash2 aria-hidden /> Tamamen sil
              </button>
            </>
          )}
        </div>
      </main>
      <DersPenceresi olay={secili} onKapat={() => setSecili(null)} />
      <EkDersPenceresi acik={ekDers} ogrenciId={o.id} onKapat={() => setEkDers(false)} />
      <ProgramSatiriPenceresi ogrenci={o} satir={satir} onKapat={() => setSatir(null)} />
      {yardim.pencere}
    </>
  );
}
