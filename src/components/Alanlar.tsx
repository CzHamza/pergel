import { useId, useState, type ReactNode } from 'react';
import { Minus, Plus, TriangleAlert } from 'lucide-react';
import { tutarOku } from '../lib/para';
import type { Gun } from '../domain/types';
import { bugun, gunEkle, GUN_ADLARI } from '../lib/tarih';

interface AlanProps {
  etiket: string;
  ipucu?: ReactNode;
  hata?: string | null;
  children: (p: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}

/** Etiket + ipucu + hata mesajı ile bir form alanı */
export function Alan({ etiket, ipucu, hata, children }: AlanProps) {
  const id = useId();
  const ipucuId = `${id}-ipucu`;
  const hataId = `${id}-hata`;
  const describedBy = [ipucu ? ipucuId : '', hata ? hataId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="alan">
      <label htmlFor={id}>{etiket}</label>
      {ipucu && (
        <span id={ipucuId} className="alan__ipucu">
          {ipucu}
        </span>
      )}
      {children({ id, describedBy, invalid: !!hata })}
      {hata && (
        <span id={hataId} className="alan__hata">
          <TriangleAlert aria-hidden size={20} /> {hata}
        </span>
      )}
    </div>
  );
}

export function MetinAlani(p: {
  etiket: string;
  deger: string;
  onDegis: (v: string) => void;
  ipucu?: ReactNode;
  hata?: string | null;
  tur?: 'text' | 'tel';
  otomatikTamamlama?: string;
  yerTutucu?: string;
  cokSatir?: boolean;
  zorunlu?: boolean;
}) {
  return (
    <Alan etiket={p.etiket} ipucu={p.ipucu} hata={p.hata}>
      {({ id, describedBy, invalid }) => (
        <div className="girdi-grubu">
          {p.cokSatir ? (
            <textarea
              id={id}
              className="girdi"
              value={p.deger}
              onChange={(e) => p.onDegis(e.target.value)}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              placeholder={p.yerTutucu}
            />
          ) : (
            <input
              id={id}
              className="girdi"
              type={p.tur ?? 'text'}
              inputMode={p.tur === 'tel' ? 'tel' : undefined}
              autoComplete={p.otomatikTamamlama ?? 'off'}
              autoCapitalize={p.tur === 'tel' ? 'off' : 'sentences'}
              value={p.deger}
              onChange={(e) => p.onDegis(e.target.value)}
              aria-describedby={describedBy}
              aria-invalid={invalid}
              aria-required={p.zorunlu}
              placeholder={p.yerTutucu}
            />
          )}
        </div>
      )}
    </Alan>
  );
}

/** Para girişi: rakam klavyesi açılır, ₺ işareti sağda */
export function TutarAlani(p: {
  etiket: string;
  deger: string;
  onDegis: (v: string) => void;
  ipucu?: ReactNode;
  hata?: string | null;
}) {
  return (
    <Alan etiket={p.etiket} ipucu={p.ipucu} hata={p.hata}>
      {({ id, describedBy, invalid }) => (
        <div className="tutar-girdisi">
          <input
            id={id}
            className="girdi"
            inputMode="decimal"
            autoComplete="off"
            value={p.deger}
            onChange={(e) => p.onDegis(e.target.value.replace(/[^\d.,]/g, ''))}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            placeholder="0"
          />
        </div>
      )}
    </Alan>
  );
}

/** Form gönderilemediğinde ilk hatalı alanı ekranın ortasına getirir (yazı alanıysa imleci oraya koyar) */
export function ilkHatayaGit() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('main [aria-invalid="true"], main .alan__hata, dialog[open] [aria-invalid="true"]');
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (el.matches('input, textarea, select')) el.focus({ preventScroll: true });
  });
}

export function tutarHatasi(metin: string, zorunlu = true): string | null {
  if (!metin.trim()) return zorunlu ? 'Tutarı yazın' : null;
  const t = tutarOku(metin);
  if (t === null) return 'Tutarı yalnızca rakamla yazın, ör. 1500';
  if (t < 0) return 'Tutar eksi olamaz';
  return null;
}

interface SecimSecenegi<T extends string | number> {
  deger: T;
  etiket: ReactNode;
  aciklama?: ReactNode;
}

/** Büyük düğmelerle tek seçim (radyo grubu) */
export function Secimler<T extends string | number>(p: {
  etiket: string;
  ipucu?: ReactNode;
  secenekler: SecimSecenegi<T>[];
  deger: T | null;
  onDegis: (v: T) => void;
  sutun?: 'ikili' | 'uclu' | 'dortlu' | 'tek';
  hata?: string | null;
  etiketGizli?: boolean;
}) {
  const id = useId();
  return (
    <div className="alan">
      <span id={id} className={p.etiketGizli ? 'gizli' : 'alan__etiket'}>
        {p.etiket}
      </span>
      {p.ipucu && <span className="alan__ipucu">{p.ipucu}</span>}
      <div role="radiogroup" aria-labelledby={id} className={`secimler ${p.sutun ? `secimler--${p.sutun}` : ''}`}>
        {p.secenekler.map((s) => (
          <button
            key={String(s.deger)}
            type="button"
            role="radio"
            aria-checked={p.deger === s.deger}
            className={`secim ${s.aciklama ? 'secim--aciklamali' : ''}`}
            onClick={() => p.onDegis(s.deger)}
          >
            {s.etiket}
            {s.aciklama && <span className="secim__aciklama">{s.aciklama}</span>}
          </button>
        ))}
      </div>
      {p.hata && (
        <span className="alan__hata">
          <TriangleAlert aria-hidden size={20} /> {p.hata}
        </span>
      )}
    </div>
  );
}

export const GUN_SECENEKLERI = ([1, 2, 3, 4, 5, 6, 7] as Gun[]).map((g) => ({ deger: g, etiket: GUN_ADLARI[g] }));

/** Haftanın günleri: birden fazla gün seçilebilir, seçili güne yeniden dokununca seçim kalkar */
export function GunlerSecici(p: { deger: Gun[]; onDegis: (v: Gun[]) => void }) {
  const id = useId();
  return (
    <div className="alan">
      <span id={id} className="alan__etiket">
        Hangi günler?
      </span>
      <span id={`${id}-ipucu`} className="alan__ipucu">
        Birden fazla gün seçebilirsiniz
      </span>
      <div role="group" aria-labelledby={id} aria-describedby={`${id}-ipucu`} className="secimler secimler--ikili">
        {GUN_SECENEKLERI.map(({ deger: g, etiket }) => {
          const secili = p.deger.includes(g);
          return (
            <button
              key={g}
              type="button"
              role="checkbox"
              aria-checked={secili}
              className="secim"
              onClick={() => p.onDegis(secili ? p.deger.filter((x) => x !== g) : [...p.deger, g].sort((a, b) => a - b))}
            >
              {etiket}
            </button>
          );
        })}
      </div>
      {p.deger.length > 1 && (
        <span className="alan__ipucu" role="status">
          Aşağıda seçtiğiniz saat ve süre {p.deger.length} gün için de aynı olur. Saati farklı olan günü ayrıca ekleyin.
        </span>
      )}
    </div>
  );
}

const SAATLER = Array.from({ length: 15 }, (_, i) => String(i + 8).padStart(2, '0')); // 08..22
const DAKIKALAR = ['00', '15', '30', '45'];

/** Saat seçici: önce saat, sonra dakika. Klavye gerektirmez. */
export function SaatSecici(p: { etiket: string; deger: string; onDegis: (v: string) => void; hata?: string | null }) {
  const [s, d] = p.deger ? p.deger.split(':') : ['', ''];
  const id = useId();
  const digerDakika = d && !DAKIKALAR.includes(d);
  return (
    <div className="alan">
      <span id={id} className="alan__etiket">
        {p.etiket}
        {p.deger && <> <span className="rozet rozet--mavi" style={{ fontSize: '1.0625rem' }}>{p.deger}</span></>}
      </span>
      <span className="alan__ipucu">Saati seçin:</span>
      <div role="radiogroup" aria-labelledby={id} className="saat-secici">
        {SAATLER.map((h) => (
          <button
            key={h}
            type="button"
            role="radio"
            aria-checked={s === h}
            className="secim"
            onClick={() => p.onDegis(`${h}:${d || '00'}`)}
          >
            {h}:00
          </button>
        ))}
      </div>
      <span className="alan__ipucu">Dakikası:</span>
      <div role="radiogroup" aria-label="Dakika" className="secimler secimler--dortlu">
        {DAKIKALAR.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={d === m}
            className="secim"
            onClick={() => p.onDegis(`${s || '17'}:${m}`)}
          >
            :{m}
          </button>
        ))}
      </div>
      {digerDakika && <span className="alan__ipucu">Şu anki dakika: {d}</span>}
      {p.hata && (
        <span className="alan__hata">
          <TriangleAlert aria-hidden size={20} /> {p.hata}
        </span>
      )}
    </div>
  );
}

export const SURE_SECENEKLERI = [
  { deger: 45, etiket: '45 dakika' },
  { deger: 60, etiket: '1 saat' },
  { deger: 90, etiket: '1,5 saat' },
  { deger: 120, etiket: '2 saat' },
];

export function SureSecici(p: { etiket?: string; deger: number; onDegis: (v: number) => void }) {
  const standart = SURE_SECENEKLERI.some((s) => s.deger === p.deger);
  const [baskaSecildi, setBaskaSecildi] = useState(false);
  const diger = baskaSecildi || !standart;
  return (
    <div className="alan">
      <Secimler
        etiket={p.etiket ?? 'Ders ne kadar sürüyor?'}
        secenekler={[...SURE_SECENEKLERI, { deger: -1, etiket: 'Başka' }]}
        deger={diger ? -1 : p.deger}
        onDegis={(v) => {
          if (v === -1) setBaskaSecildi(true);
          else {
            setBaskaSecildi(false);
            p.onDegis(v);
          }
        }}
        sutun="ikili"
      />
      {diger && (
        <Sayac
          etiket="Süre (dakika)"
          deger={p.deger}
          onDegis={p.onDegis}
          adim={15}
          enAz={15}
          enCok={300}
        />
      )}
    </div>
  );
}

/** Tarih: hızlı seçim düğmeleri + telefonun takvimi */
export function TarihAlani(p: { etiket: string; deger: string; onDegis: (v: string) => void; hizli?: 'gecmis' | 'gelecek' | 'yok'; hata?: string | null }) {
  const b = bugun();
  // Klavyeyle yıl yazılırken ara değerler gelir (0002, 0020...); yıl tamamlanmadan dışarı verilmez
  const [taslak, setTaslak] = useState<string | null>(null);
  const hizli =
    p.hizli === 'gecmis'
      ? [
          { t: b, e: 'Bugün' },
          { t: gunEkle(b, -1), e: 'Dün' },
        ]
      : p.hizli === 'yok'
        ? []
        : [
            { t: b, e: 'Bugün' },
            { t: gunEkle(b, 1), e: 'Yarın' },
          ];
  return (
    <Alan etiket={p.etiket} hata={p.hata} ipucu={hizli.length ? 'Hızlı seçin ya da takvimden seçin' : undefined}>
      {({ id, describedBy, invalid }) => (
        <>
          <div className="secimler secimler--ikili" hidden={!hizli.length}>
            {hizli.map((h) => (
              <button
                key={h.e}
                type="button"
                className="secim"
                aria-pressed={p.deger === h.t}
                onClick={() => p.onDegis(h.t)}
              >
                {h.e}
              </button>
            ))}
          </div>
          <input
            id={id}
            className="girdi"
            type="date"
            value={taslak ?? p.deger}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) return;
              if (v >= '2000-01-01' && v < '2100-01-01') {
                setTaslak(null);
                p.onDegis(v);
              } else setTaslak(v);
            }}
            onBlur={() => setTaslak(null)}
            aria-describedby={describedBy}
            aria-invalid={invalid}
          />
        </>
      )}
    </Alan>
  );
}

/** - [sayı] + sayacı */
export function Sayac(p: {
  etiket: string;
  deger: number;
  onDegis: (v: number) => void;
  adim?: number;
  enAz?: number;
  enCok?: number;
  etiketGizli?: boolean;
}) {
  const id = useId();
  const adim = p.adim ?? 1;
  const enAz = p.enAz ?? 0;
  const enCok = p.enCok ?? 9999;
  const sinirla = (v: number) => Math.min(enCok, Math.max(enAz, v));
  // Yazarken kutu boş ya da en azın altında kalabilir; sınır, kutudan çıkınca uygulanır
  const [taslak, setTaslak] = useState<string | null>(null);
  return (
    <div className="alan">
      <label htmlFor={id} className={p.etiketGizli ? 'gizli' : undefined}>
        {p.etiket}
      </label>
      <div className="sayac">
        <button type="button" aria-label={`${p.etiket}: azalt`} onClick={() => p.onDegis(sinirla(p.deger - adim))}>
          <Minus aria-hidden />
        </button>
        <input
          id={id}
          className="girdi"
          inputMode="numeric"
          value={taslak ?? String(p.deger)}
          onChange={(e) => {
            const rakam = e.target.value.replace(/\D/g, '').slice(0, 5);
            const n = Number(rakam);
            if (rakam && n >= enAz) {
              setTaslak(null);
              p.onDegis(sinirla(n));
            } else setTaslak(rakam);
          }}
          onBlur={() => {
            if (taslak !== null) p.onDegis(sinirla(Number(taslak)));
            setTaslak(null);
          }}
          onFocus={(e) => e.target.select()}
        />
        <button type="button" aria-label={`${p.etiket}: artır`} onClick={() => p.onDegis(sinirla(p.deger + adim))}>
          <Plus aria-hidden />
        </button>
      </div>
    </div>
  );
}
