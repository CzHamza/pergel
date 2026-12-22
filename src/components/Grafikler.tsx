import { useState } from 'react';

/*
 * İki küçük grafik. Tek seri olduğu için lejant yok; renk tek başına bilgi taşımıyor.
 * Fare üzerine gelme yerine dokunarak seçme: seçilen değer grafiğin üstünde yazı olarak görünür.
 * Renk denetimi: #2446A6 kâğıt zeminde 3:1'in üzerinde (dataviz validate_palette ile kontrol edildi).
 */

const MAVI = '#2446A6';
const MAVI_SECILI = '#1a347f';
const IZGARA = '#DCE5F1';
const YAZI = '#3D4A66';

function guzelUstSinir(max: number): number {
  if (max <= 0) return 1;
  const us = Math.pow(10, Math.floor(Math.log10(max)));
  const n = max / us;
  const adim = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return adim * us;
}

const kisaSayi = (n: number) => {
  if (n >= 1_000_000) return `${String(Math.round(n / 100_000) / 10).replace('.', ',')} mn`;
  if (n >= 1000) return `${String(Math.round(n / 100) / 10).replace('.', ',')} bin`;
  return String(Math.round(n * 10) / 10).replace('.', ',');
};

export interface CubukVerisi {
  etiket: string;
  uzunEtiket: string;
  deger: number;
  degerYazi: string;
}

export function CubukGrafik({ veriler, baslik }: { veriler: CubukVerisi[]; baslik: string }) {
  const [secili, setSecili] = useState(veriler.length - 1);
  const G = 340;
  const Y = 210;
  const sol = 54;
  const alt = 32;
  const ust = 12;
  const max = guzelUstSinir(Math.max(...veriler.map((v) => v.deger), 0));
  const alan = (G - sol) / veriler.length;
  const genislik = Math.min(36, alan - 10);
  const y = (d: number) => ust + (Y - ust - alt) * (1 - d / max);
  const s = veriler[secili];

  return (
    <figure style={{ margin: 0 }}>
      <figcaption className="ipucu" aria-live="polite" style={{ minHeight: '1.5em' }}>
        {s ? (
          <>
            <strong style={{ color: 'var(--murekkep)' }}>{s.uzunEtiket}:</strong> {s.degerYazi}
          </>
        ) : null}
      </figcaption>
      <svg className="grafik" viewBox={`0 0 ${G} ${Y}`} role="img" aria-label={`${baslik}. ${veriler.map((v) => `${v.uzunEtiket}: ${v.degerYazi}`).join('; ')}`}>
        {[0, 0.5, 1].map((o) => (
          <g key={o}>
            <line x1={sol} x2={G} y1={y(max * o)} y2={y(max * o)} stroke={IZGARA} strokeWidth={1} />
            <text x={sol - 6} y={y(max * o) + 4} textAnchor="end" fontSize={15} fill={YAZI}>
              {kisaSayi(max * o)}
            </text>
          </g>
        ))}
        {veriler.map((v, i) => {
          const x = sol + alan * i + (alan - genislik) / 2;
          const yy = y(v.deger);
          const h = Math.max(0, Y - alt - yy);
          const r = Math.min(4, h / 2, genislik / 2);
          // Yalnızca üst köşeleri yuvarlatılmış, tabana oturan çubuk
          const yol = h > 0 ? `M${x},${Y - alt} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + genislik - r} Q${x + genislik},${yy} ${x + genislik},${yy + r} V${Y - alt} Z` : '';
          return (
            <g key={v.etiket} onClick={() => setSecili(i)} style={{ cursor: 'pointer' }}>
              {/* dokunma alanı çubuktan geniş */}
              <rect x={sol + alan * i} y={ust} width={alan} height={Y - ust} fill="transparent" />
              {yol && <path d={yol} fill={i === secili ? MAVI_SECILI : MAVI} opacity={i === secili ? 1 : 0.75} />}
              <text x={x + genislik / 2} y={Y - 9} textAnchor="middle" fontSize={15} fill={i === secili ? '#16233F' : YAZI} fontWeight={i === secili ? 700 : 400}>
                {v.etiket}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="ipucu" style={{ fontSize: '0.9375rem' }}>Bir aya dokunursanız tutarı üstte yazar.</p>
    </figure>
  );
}

export interface NoktaVerisi {
  etiket: string;
  uzunEtiket: string;
  deger: number;
}

export function CizgiGrafik({ veriler, hedef, baslik, birim = 'net' }: { veriler: NoktaVerisi[]; hedef?: number; baslik: string; birim?: string }) {
  const [secili, setSecili] = useState(veriler.length - 1);
  if (veriler.length === 0) return null;
  const G = 340;
  const Y = 200;
  const sol = 40;
  const sag = 16;
  const alt = 30;
  const ust = 14;
  const degerler = veriler.map((v) => v.deger).concat(hedef ? [hedef] : []);
  const maxV = Math.max(...degerler);
  const minV = Math.min(...degerler);
  const pay = Math.max(5, (maxV - minV) * 0.15);
  const ustS = Math.ceil((maxV + pay) / 5) * 5;
  // Net eksiye düşebilir (çok yanlışta); o zaman eksen sıfırın altına iner
  const altS = Math.max(minV < 0 ? -Infinity : 0, Math.floor((minV - pay) / 5) * 5);
  const x = (i: number) => (veriler.length === 1 ? (sol + G - sag) / 2 : sol + ((G - sol - sag) * i) / (veriler.length - 1));
  const y = (d: number) => ust + (Y - ust - alt) * (1 - (d - altS) / (ustS - altS || 1));
  const yol = veriler.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v.deger)}`).join(' ');
  const s = veriler[secili];
  const fmt = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
  const izgara = [altS, (altS + ustS) / 2, ustS];
  // Son değerin etiketi hedef çizgisine çok yakınsa noktanın altına yazılır
  const sonY = y(veriler[veriler.length - 1].deger);
  const hedefY = hedef ? y(hedef) : null;
  const sonEtiketY = hedefY !== null && sonY > hedefY && sonY - hedefY < 28 ? sonY + 26 : sonY - 13;

  return (
    <figure style={{ margin: 0 }}>
      <figcaption className="ipucu" aria-live="polite" style={{ minHeight: '1.5em' }}>
        {s && (
          <>
            <strong style={{ color: 'var(--murekkep)' }}>{s.uzunEtiket}:</strong> {fmt(s.deger)} {birim}
          </>
        )}
      </figcaption>
      <svg className="grafik" viewBox={`0 0 ${G} ${Y}`} role="img" aria-label={`${baslik}. ${veriler.map((v) => `${v.uzunEtiket}: ${fmt(v.deger)} ${birim}`).join('; ')}${hedef ? `. Hedef ${fmt(hedef)} ${birim}` : ''}`}>
        {izgara.map((d) => (
          <g key={d}>
            <line x1={sol} x2={G - sag} y1={y(d)} y2={y(d)} stroke={IZGARA} strokeWidth={1} />
            <text x={sol - 6} y={y(d) + 4} textAnchor="end" fontSize={15} fill={YAZI}>
              {fmt(d)}
            </text>
          </g>
        ))}
        {hedef !== undefined && hedef > 0 && (
          <g>
            <line x1={sol} x2={G - sag} y1={y(hedef)} y2={y(hedef)} stroke="#1C7A36" strokeWidth={2} strokeDasharray="6 5" />
            <text x={sol + 4} y={y(hedef) - 6} textAnchor="start" fontSize={15} fill="#1C7A36" fontWeight={700}>
              Hedef {fmt(hedef)}
            </text>
          </g>
        )}
        <path d={yol} fill="none" stroke={MAVI} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {veriler.map((v, i) => (
          <g key={i} onClick={() => setSecili(i)} style={{ cursor: 'pointer' }}>
            <rect
              x={x(i) - (G - sol - sag) / Math.max(1, veriler.length - 1) / 2}
              y={ust}
              width={(G - sol - sag) / Math.max(1, veriler.length - 1)}
              height={Y - ust}
              fill="transparent"
            />
            <circle cx={x(i)} cy={y(v.deger)} r={i === secili ? 7 : 5} fill={i === secili ? MAVI_SECILI : MAVI} stroke="#FBFCFE" strokeWidth={2} />
            {(i === 0 || i === veriler.length - 1 || veriler.length <= 4) && (
              <text x={x(i)} y={Y - 8} textAnchor={i === 0 && veriler.length > 1 ? 'start' : i === veriler.length - 1 && veriler.length > 1 ? 'end' : 'middle'} fontSize={15} fill={YAZI}>
                {v.etiket}
              </text>
            )}
          </g>
        ))}
        {/* Son değere doğrudan etiket */}
        <text x={x(veriler.length - 1)} y={sonEtiketY} textAnchor={veriler.length > 1 ? 'end' : 'middle'} fontSize={17} fontWeight={700} fill="#16233F">
          {fmt(veriler[veriler.length - 1].deger)}
        </text>
      </svg>
    </figure>
  );
}
