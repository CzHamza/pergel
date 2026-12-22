import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, FileText, MessageCircle, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { Baslik } from '../components/Iskelet';
import { CizgiGrafik } from '../components/Grafikler';
import { KonuTakibi } from '../components/KonuTakibi';
import { MetinAlani, Sayac, Secimler, TarihAlani } from '../components/Alanlar';
import { Pencere } from '../components/Pencere';
import { onayIste } from '../components/Onay';
import { islemler, useDepo } from '../store/depo';
import { ALAN_ADLARI, bolumOrtalamalari, haftaninHedefleri, netYazi, ogrenciDenemeleri, toplamNet, net } from '../domain/kocluk';
import { tekrarEdenKonular } from '../domain/gelisim';
import { konuAdi } from '../domain/konular';
import type { Deneme, DenemeTuru, Gorusme, HaftalikHedef } from '../domain/types';
import { bugun, gunEkle, haftaBasi, kisaTarih, AY_ADLARI } from '../lib/tarih';
import { git } from '../lib/rota';
import { whatsappLinki } from '../lib/telefon';
import { whatsappAc } from '../lib/paylas';
import { haftalikHedefMesaji, haftalikKoclukRaporu } from '../domain/mesajlar';
import { iletisim } from '../domain/ogrenci';

type Bolum = 'denemeler' | 'hedefler' | 'konular' | 'gorusmeler';

export function KoclukOgrenci({ id, bolum, tur }: { id: string; bolum?: string; tur: DenemeTuru }) {
  const veri = useDepo((s) => s.veri);
  const o = veri.ogrenciler.find((x) => x.id === id);
  const aktif: Bolum = (['denemeler', 'hedefler', 'konular', 'gorusmeler'] as Bolum[]).includes(bolum as Bolum) ? (bolum as Bolum) : 'denemeler';

  if (!o) {
    return (
      <>
        <Baslik baslik="Öğrenci bulunamadı" geriYolu="/kocluk" />
        <main className="sayfa" />
      </>
    );
  }
  const k = o.kocluk;
  const bugunT = bugun();
  const denemeler = ogrenciDenemeleri(veri, o.id);
  const kisi = iletisim(o);

  const raporGonder = () => {
    const sonDeneme = denemeler.at(-1);
    const ayniTur = sonDeneme ? denemeler.filter((d) => d.tur === sonDeneme.tur) : [];
    const link = whatsappLinki(
      kisi?.telefon,
      haftalikKoclukRaporu({
        ogrenci: o,
        ogretmen: veri.ayarlar.ogretmenAdi,
        sonDeneme,
        oncekiDeneme: ayniTur.length > 1 ? ayniTur.at(-2) : undefined,
        hedefler: haftaninHedefleri(veri, o.id, bugunT),
      }),
    );
    if (link) whatsappAc(link);
  };

  const sekme = (b: Bolum, etiket: string) => (
    <button key={b} type="button" className="secim" aria-current={aktif === b ? 'page' : undefined} onClick={() => git(`/kocluk/${o.id}/${b}`, { degistir: true })}>
      {etiket}
    </button>
  );

  return (
    <>
      <Baslik
        baslik={o.ad}
        alt={`${k ? ALAN_ADLARI[k.alan] : ''}${k?.hedef ? ` · Hedef: ${k.hedef}` : ''}`}
        geriYolu="/kocluk"
      />
      <main className="sayfa">
        <nav aria-label="Koçluk bölümleri" className="bolum-sekmeleri">
          {sekme('denemeler', 'Denemeler')}
          {sekme('hedefler', 'Haftalık görevler')}
          {sekme('konular', 'Konular')}
          {sekme('gorusmeler', 'Görüşme notları')}
        </nav>

        {aktif === 'denemeler' && <Denemeler ogrenciId={o.id} hedefTyt={k?.hedefTytNet} hedefAyt={k?.hedefAytNet} alanTyt={k?.alan === 'TYT'} secilenTur={tur} />}
        {aktif === 'hedefler' && <Hedefler ogrenciId={o.id} />}
        {aktif === 'konular' && <KonuTakibi ogrenci={o} />}
        {aktif === 'gorusmeler' && <Gorusmeler ogrenciId={o.id} />}

        <hr className="ayrac" />
        <div className="dugme-yigini">
          {kisi && (
            <button type="button" className="dugme dugme--whatsapp dugme--tam" onClick={raporGonder}>
              <MessageCircle aria-hidden /> {kisi.kimeYazi} haftalık rapor gönder
            </button>
          )}
          {!kisi && <p className="ipucu">Veliye rapor gönderebilmek için öğrencinin bilgilerine veli telefonunu ekleyin.</p>}
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git(`/ogrenci/${o.id}/gelisim`)}>
            <FileText aria-hidden /> Aylık gelişim raporu
          </button>
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => git(`/ogrenci/${o.id}`)}>
            Öğrencinin ders ve ödeme sayfası
          </button>
        </div>
      </main>
    </>
  );
}

// ---------- Denemeler ----------

function Denemeler({ ogrenciId, hedefTyt, hedefAyt, alanTyt, secilenTur }: { ogrenciId: string; hedefTyt?: number; hedefAyt?: number; alanTyt: boolean; secilenTur: DenemeTuru }) {
  const veri = useDepo((s) => s.veri);
  // Seçilen tür adreste durur: AYT denemesi ekleyip dönünce AYT listesi açık kalır
  const tur: DenemeTuru = alanTyt ? 'TYT' : secilenTur;
  const setTur = (t: DenemeTuru) => git(`/kocluk/${ogrenciId}/denemeler/${t}`, { degistir: true });
  const liste = ogrenciDenemeleri(veri, ogrenciId, tur);
  const bolumler = bolumOrtalamalari(liste, 3);
  const enZayif = [...bolumler].sort((a, b) => a.ortalamaNet / a.soru - b.ortalamaNet / b.soru)[0];
  const hedef = tur === 'TYT' ? hedefTyt : hedefAyt;

  return (
    <section className="bolum">
      {!alanTyt && (
        <Secimler
          etiket="Sınav türü"
          etiketGizli
          secenekler={[
            { deger: 'TYT', etiket: 'TYT' },
            { deger: 'AYT', etiket: 'AYT' },
          ]}
          deger={tur}
          onDegis={setTur}
          sutun="ikili"
        />
      )}
      <button type="button" className="dugme dugme--ana dugme--tam" style={{ marginTop: '1rem' }} onClick={() => git(`/kocluk/${ogrenciId}/deneme-ekle/${tur}`)}>
        <Plus aria-hidden /> {tur} deneme sonucu ekle
      </button>

      {liste.length === 0 ? (
        <p className="ipucu" style={{ marginTop: '1rem' }}>Henüz {tur} denemesi girilmedi.</p>
      ) : (
        <>
          <h2 style={{ marginTop: '1.5rem' }}>{tur} netleri</h2>
          <CizgiGrafik
            // Tür ya da deneme sayısı değişince seçili nokta yeniden son deneme olsun
            key={`${tur}-${liste.length}`}
            baslik={`${tur} toplam net gelişimi`}
            hedef={hedef}
            veriler={liste.slice(-8).map((d) => {
              const [, m, g] = d.tarih.split('-').map(Number);
              return { etiket: `${g} ${AY_ADLARI[m - 1]}`, uzunEtiket: `${kisaTarih(d.tarih)}, ${d.ad}`, deger: toplamNet(d) };
            })}
          />
          {enZayif && liste.length >= 2 && (
            <div className="uyari uyari--sari">
              <TriangleAlert aria-hidden />
              <span>
                <span className="uyari__baslik">Son denemelerde en çok zorlandığı test: {enZayif.ad}</span>
                Ortalama {netYazi(enZayif.ortalamaNet)} net ({enZayif.soru} soruda).
              </span>
            </div>
          )}
          <YanlisKonular ogrenciId={ogrenciId} denemeler={liste} />
          <h2 style={{ marginTop: '1.5rem' }}>Girilen denemeler</h2>
          <ul className="liste" style={{ marginTop: '0.5rem' }}>
            {[...liste].reverse().map((d) => (
              <li key={d.id}>
                <button type="button" className="satir-dugme" onClick={() => git(`/kocluk/${ogrenciId}/deneme/${d.id}`)}>
                  <span className="satir__govde">
                    <span className="satir__ad" style={{ display: 'block' }}>
                      {d.ad}
                    </span>
                    <span className="satir__alt" style={{ display: 'block', fontWeight: 700 }}>
                      {kisaTarih(d.tarih)}
                    </span>
                    <span className="satir__alt" style={{ display: 'block' }}>
                      {d.bolumler.map((b) => `${b.ad.replace(' Bilimleri', '').replace('Temel ', '')} ${netYazi(net(b))}`).join(' · ')}
                    </span>
                  </span>
                  <span className="satir__sag">
                    <span style={{ fontSize: '1.375rem', fontWeight: 700 }}>{netYazi(toplamNet(d))}</span>
                    <span className="satir__alt" style={{ display: 'block' }}>net</span>
                  </span>
                  <ChevronRight aria-hidden className="ok" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Son denemelerde en çok yanlış yapılan konular; tek dokunuşla bu haftanın görevi olur */
function YanlisKonular({ ogrenciId, denemeler }: { ogrenciId: string; denemeler: Deneme[] }) {
  const veri = useDepo((s) => s.veri);
  const bugunT = bugun();
  const konular = tekrarEdenKonular(denemeler).slice(0, 5);
  if (!konular.length) {
    return <p className="ipucu" style={{ marginTop: '1rem' }}>Deneme eklerken yanlış yapılan konuları da seçerseniz, en çok zorlandığı konular burada görünür.</p>;
  }
  const gorevler = haftaninHedefleri(veri, ogrenciId, bugunT);
  return (
    <>
      <h2 style={{ marginTop: '1.5rem' }}>En çok yanlış yaptığı konular</h2>
      <p className="ipucu">{denemeler.length > 1 ? `Son ${Math.min(5, denemeler.length)} denemeye göre` : 'Son denemeye göre'}</p>
      <ul className="liste" style={{ marginTop: '0.5rem' }}>
        {konular.map(({ anahtar, kez }) => (
          <li key={anahtar} style={{ padding: '0.75rem 0.25rem' }}>
            <span className="satir__ad" style={{ display: 'block' }}>{konuAdi(anahtar)}</span>
            <span className="satir__alt" style={{ display: 'block' }}>{kez} denemede yanlış</span>
            {gorevler.some((g) => g.konu === anahtar) ? (
              <span className="rozet rozet--yesil" style={{ marginTop: '0.5rem' }}><Check aria-hidden /> Bu haftanın görevlerinde</span>
            ) : (
              <button
                type="button"
                className="dugme dugme--ikincil dugme--kucuk"
                style={{ marginTop: '0.5rem' }}
                aria-label={`${konuAdi(anahtar)}: Haftalık görevlere ekle`}
                onClick={() => islemler.hedefEkle({ ogrenciId, hafta: haftaBasi(bugunT), metin: `${konuAdi(anahtar)}: konu tekrarı ve soru çözümü`, konu: anahtar, tamam: false })}
              >
                <Plus aria-hidden /> Haftalık görevlere ekle
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

// ---------- Haftalık hedefler ----------

function Hedefler({ ogrenciId }: { ogrenciId: string }) {
  const veri = useDepo((s) => s.veri);
  const o = veri.ogrenciler.find((x) => x.id === ogrenciId)!;
  const bugunT = bugun();
  const [hafta, setHafta] = useState(haftaBasi(bugunT));
  const [yeni, setYeni] = useState(false);
  const [metin, setMetin] = useState('');
  const [soru, setSoru] = useState(0);
  const [duzenle, setDuzenle] = useState<HaftalikHedef | null>(null);
  const hedefler = haftaninHedefleri(veri, ogrenciId, hafta);
  const gecenHafta = gunEkle(hafta, -7);
  const gecenBitmeyen = haftaninHedefleri(veri, ogrenciId, gecenHafta).filter((h) => !h.tamam);
  const buHafta = hafta === haftaBasi(bugunT);
  const ogrenciTel = o.telefon;

  const ekle = () => {
    if (!metin.trim()) return;
    islemler.hedefEkle({ ogrenciId, hafta, metin: metin.trim(), hedefSoru: soru || undefined, cozulenSoru: soru ? 0 : undefined, tamam: false });
    setMetin('');
    setSoru(0);
    setYeni(false);
  };

  return (
    <section className="bolum">
      <div className="hafta-gezgini" style={{ marginTop: 0 }}>
        <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setHafta(gunEkle(hafta, -7))}>
          <ChevronLeft aria-hidden /> Önceki
        </button>
        <div className="hafta-gezgini__metin" aria-live="polite">
          {buHafta ? 'Bu hafta' : `${kisaTarih(hafta)} haftası`}
        </div>
        <button type="button" className="dugme dugme--ikincil dugme--kucuk" onClick={() => setHafta(gunEkle(hafta, 7))}>
          Sonraki <ChevronRight aria-hidden />
        </button>
      </div>

      {hedefler.length === 0 && <p className="ipucu" style={{ marginTop: '1rem' }}>Bu hafta için görev yazılmadı.</p>}
      <ul className="liste" style={{ marginTop: '1rem' }}>
        {hedefler.map((h) => (
          <li key={h.id} style={{ padding: '0.75rem 0.25rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button
                type="button"
                role="checkbox"
                aria-checked={h.tamam}
                aria-label={`${h.metin}: ${h.tamam ? 'tamamlandı' : 'tamamlanmadı'}`}
                onClick={() => islemler.hedefGuncelle(h.id, { tamam: !h.tamam }, h.tamam ? 'Görev geri açıldı' : 'Görev tamamlandı')}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  border: `3px solid ${h.tamam ? 'var(--yesil)' : 'var(--cizgi)'}`,
                  background: h.tamam ? 'var(--yesil)' : 'var(--beyaz)',
                  color: 'var(--beyaz)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                {h.tamam && <Check aria-hidden size={30} strokeWidth={3} />}
              </button>
              <span className="satir__govde" style={{ textDecoration: h.tamam ? 'line-through' : undefined }}>
                <span className="satir__ad">{h.metin}</span>
                {h.hedefSoru ? (
                  <span className="satir__alt" style={{ display: 'block' }}>
                    {h.cozulenSoru ?? 0} / {h.hedefSoru} soru
                  </span>
                ) : null}
              </span>
              <button type="button" className="dugme dugme--sade dugme--kucuk" onClick={() => setDuzenle(h)} aria-label={`${h.metin}: düzenle`}>
                <Pencil aria-hidden /> Düzenle
              </button>
            </div>
            {h.hedefSoru ? (
              <div className="ilerleme ilerleme--yesil" aria-hidden style={{ marginLeft: 60 }}>
                <span style={{ width: `${Math.min(100, ((h.cozulenSoru ?? 0) / h.hedefSoru) * 100)}%` }} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {yeni ? (
        <div className="kutu form">
          <MetinAlani etiket="Görev" deger={metin} onDegis={setMetin} yerTutucu="ör. Paragraf sorusu, Türev tekrarı" />
          <Sayac etiket="Kaç soru çözülecek? (isteğe bağlı)" deger={soru} onDegis={setSoru} adim={25} enAz={0} enCok={5000} />
          <button type="button" className="dugme dugme--ana dugme--tam" onClick={ekle} disabled={!metin.trim()}>
            <Check aria-hidden /> Görevi ekle
          </button>
          <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => setYeni(false)}>
            Vazgeç
          </button>
        </div>
      ) : (
        <div className="dugme-yigini" style={{ marginTop: '1rem' }}>
          <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => setYeni(true)}>
            <Plus aria-hidden /> Görev ekle
          </button>
          {gecenBitmeyen.length > 0 && hedefler.length === 0 && (
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => islemler.hedefleriTasi(ogrenciId, gecenHafta, hafta)}>
              Geçen haftanın bitmeyen {gecenBitmeyen.length} görevini bu haftaya taşı
            </button>
          )}
          {ogrenciTel && hedefler.length > 0 && whatsappLinki(ogrenciTel, '') && (
            <button
              type="button"
              className="dugme dugme--whatsapp dugme--tam"
              onClick={() => whatsappAc(whatsappLinki(ogrenciTel, haftalikHedefMesaji({ ogrenci: o, ogretmen: veri.ayarlar.ogretmenAdi, hedefler }))!)}
            >
              <MessageCircle aria-hidden /> Görevleri öğrenciye gönder
            </button>
          )}
        </div>
      )}

      <HedefDuzenle hedef={duzenle} onKapat={() => setDuzenle(null)} />
    </section>
  );
}

function HedefDuzenle({ hedef, onKapat }: { hedef: HaftalikHedef | null; onKapat: () => void }) {
  const [metin, setMetin] = useState('');
  const [cozulen, setCozulen] = useState(0);
  const [hedefSoru, setHedefSoru] = useState(0);
  const [hedefId, setHedefId] = useState<string | null>(null);
  if (hedef && hedef.id !== hedefId) {
    setHedefId(hedef.id);
    setMetin(hedef.metin);
    setCozulen(hedef.cozulenSoru ?? 0);
    setHedefSoru(hedef.hedefSoru ?? 0);
  }
  return (
    <Pencere acik={!!hedef} onKapat={() => { setHedefId(null); onKapat(); }} baslik="Görevi düzenle" kapatYazisi="Vazgeç">
      {hedef && (
        <div className="form" style={{ marginTop: 0 }}>
          <MetinAlani etiket="Görev" deger={metin} onDegis={setMetin} />
          {hedefSoru > 0 && <Sayac etiket="Çözülen soru" deger={cozulen} onDegis={setCozulen} adim={10} enAz={0} enCok={10000} />}
          <Sayac etiket="Kaç soru çözülecek?" deger={hedefSoru} onDegis={setHedefSoru} adim={25} enAz={0} enCok={10000} />
          <button
            type="button"
            className="dugme dugme--ana dugme--tam"
            onClick={() => {
              islemler.hedefGuncelle(hedef.id, {
                metin: metin.trim() || hedef.metin,
                hedefSoru: hedefSoru || undefined,
                cozulenSoru: hedefSoru ? cozulen : undefined,
                tamam: hedefSoru > 0 && cozulen >= hedefSoru ? true : hedef.tamam,
              });
              setHedefId(null);
              onKapat();
            }}
          >
            <Check aria-hidden /> Kaydet
          </button>
          <button
            type="button"
            className="dugme dugme--tehlike-cizgi dugme--tam"
            onClick={async () => {
              if (await onayIste({ baslik: 'Bu görev silinsin mi?', metin: hedef.metin, evet: 'Evet, sil', tehlikeli: true })) {
                islemler.hedefSil(hedef.id);
                setHedefId(null);
                onKapat();
              }
            }}
          >
            <Trash2 aria-hidden /> Görevi sil
          </button>
        </div>
      )}
    </Pencere>
  );
}

// ---------- Görüşme notları ----------

const MORAL = { 1: 'Zorlanıyor', 2: 'İdare eder', 3: 'İyi' } as const;

function Gorusmeler({ ogrenciId }: { ogrenciId: string }) {
  const gorusmeler = useDepo((s) => s.veri.gorusmeler)
    .filter((g) => g.ogrenciId === ogrenciId)
    .sort((a, b) => b.tarih.localeCompare(a.tarih));
  const [form, setForm] = useState<Gorusme | 'yeni' | null>(null);

  return (
    <section className="bolum">
      <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => setForm('yeni')}>
        <Plus aria-hidden /> Görüşme notu ekle
      </button>
      {gorusmeler.length === 0 ? (
        <p className="ipucu" style={{ marginTop: '1rem' }}>Henüz görüşme notu yok. Her haftaki görüşmeden sonra kısa bir not yazmanız yeterli.</p>
      ) : (
        <ul className="liste" style={{ marginTop: '1rem' }}>
          {gorusmeler.map((g) => (
            <li key={g.id}>
              <button type="button" className="satir-dugme" onClick={() => setForm(g)} style={{ alignItems: 'flex-start' }}>
                <span className="satir__govde">
                  <span className="satir__ad" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {kisaTarih(g.tarih)}
                    {g.moral && <span className={`rozet ${g.moral === 3 ? 'rozet--yesil' : g.moral === 2 ? 'rozet--mavi' : 'rozet--turuncu'}`}>{MORAL[g.moral]}</span>}
                  </span>
                  <span style={{ display: 'block', whiteSpace: 'pre-wrap', marginTop: '0.25rem' }}>{g.notlar}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <GorusmeFormu ogrenciId={ogrenciId} gorusme={form} onKapat={() => setForm(null)} />
    </section>
  );
}

function GorusmeFormu({ ogrenciId, gorusme, onKapat }: { ogrenciId: string; gorusme: Gorusme | 'yeni' | null; onKapat: () => void }) {
  const mevcut = gorusme && gorusme !== 'yeni' ? gorusme : null;
  const anahtar = gorusme === 'yeni' ? 'yeni' : mevcut?.id ?? null;
  const [yuklenen, setYuklenen] = useState<string | null>(null);
  const [tarih, setTarih] = useState(bugun());
  const [notlar, setNotlar] = useState('');
  const [moral, setMoral] = useState<1 | 2 | 3 | null>(null);
  if (anahtar && anahtar !== yuklenen) {
    setYuklenen(anahtar);
    setTarih(mevcut?.tarih ?? bugun());
    setNotlar(mevcut?.notlar ?? '');
    setMoral(mevcut?.moral ?? null);
  }
  const kapat = () => {
    setYuklenen(null);
    onKapat();
  };
  return (
    <Pencere acik={!!gorusme} onKapat={kapat} baslik={mevcut ? 'Görüşme notu' : 'Yeni görüşme notu'} kapatYazisi="Vazgeç">
      <div className="form" style={{ marginTop: 0 }}>
        <TarihAlani etiket="Görüşme günü" deger={tarih} onDegis={setTarih} hizli="gecmis" />
        <MetinAlani etiket="Neler konuştunuz?" deger={notlar} onDegis={setNotlar} cokSatir yerTutucu="ör. Deneme kaygısı konuştuk, her gün 30 problem" />
        <p className="ipucu">İpucu: Yazmak yerine klavyedeki mikrofon simgesine dokunup konuşabilirsiniz.</p>
        <Secimler
          etiket="Öğrenci bu hafta nasıldı?"
          secenekler={[
            { deger: 1, etiket: MORAL[1] },
            { deger: 2, etiket: MORAL[2] },
            { deger: 3, etiket: MORAL[3] },
          ]}
          deger={moral}
          onDegis={(v) => setMoral(v as 1 | 2 | 3)}
          sutun="uclu"
        />
        <button
          type="button"
          className="dugme dugme--ana dugme--tam"
          disabled={!notlar.trim()}
          onClick={() => {
            if (mevcut) islemler.gorusmeGuncelle(mevcut.id, { tarih, notlar: notlar.trim(), moral: moral ?? undefined });
            else islemler.gorusmeEkle({ ogrenciId, tarih, notlar: notlar.trim(), moral: moral ?? undefined });
            kapat();
          }}
        >
          <Check aria-hidden /> Kaydet
        </button>
        {mevcut && (
          <button
            type="button"
            className="dugme dugme--tehlike-cizgi dugme--tam"
            onClick={async () => {
              if (await onayIste({ baslik: 'Bu not silinsin mi?', evet: 'Evet, sil', tehlikeli: true })) {
                islemler.gorusmeSil(mevcut.id);
                kapat();
              }
            }}
          >
            <Trash2 aria-hidden /> Notu sil
          </button>
        )}
      </div>
    </Pencere>
  );
}
