import { jpegPdf } from './pdf';

/** Raporun parçaları; sayfaya sırayla dizilir, sığmayan parça sonraki sayfaya geçer */
export type RaporParcasi =
  | { tur: 'baslik'; metin: string }
  | { tur: 'metin'; metin: string }
  | { tur: 'ozet'; kutular: { deger: string; etiket: string }[] }
  | { tur: 'tablo'; basliklar: string[]; oranlar: number[]; satirlar: string[][] }
  | { tur: 'grafik'; svg: SVGSVGElement };

// A4, 150 nokta/inç
const EN = 1240;
const BOY = 1754;
const KENAR = 96;
const IC = EN - 2 * KENAR;
const ALT = BOY - 120;
/** İki grafik, not ve ödeme bilgisi tek sayfaya sığsın */
const GRAFIK_EN = 640;
const YAZI = '"Atkinson Hyperlegible Next", sans-serif';
const RENK = { kagit: '#FFFFFF', murekkep: '#16233F', soluk: '#4A5875', cizgi: '#DCE5F1', mavi: '#2446A6' };

/** Metni verilen genişliğe böler; satıra sığmayan uzun kelime harf harf bölünür */
export function satirlaraBol(metin: string, genislik: number, olc: (s: string) => number): string[] {
  const sonuc: string[] = [];
  for (const paragraf of metin.split('\n')) {
    let satir = '';
    for (const kelime of paragraf.split(/\s+/).filter(Boolean)) {
      const aday = satir ? `${satir} ${kelime}` : kelime;
      if (olc(aday) <= genislik) {
        satir = aday;
        continue;
      }
      if (satir) sonuc.push(satir);
      satir = '';
      for (const harf of kelime) {
        if (satir && olc(satir + harf) > genislik) {
          sonuc.push(satir);
          satir = '';
        }
        satir += harf;
      }
    }
    sonuc.push(satir);
  }
  return sonuc;
}

/** Ekrandaki grafiği resme çevirir: rapordaki grafik ekrandakinin aynısı olur */
async function svgResmi(svg: SVGSVGElement, en: number, boy: number): Promise<HTMLImageElement> {
  const kopya = svg.cloneNode(true) as SVGSVGElement;
  kopya.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  kopya.setAttribute('width', String(en));
  kopya.setAttribute('height', String(boy));
  // Resim içindeki SVG uygulamanın yazı tipine erişemez; telefonun yazı tipi kullanılır
  kopya.setAttribute('font-family', 'sans-serif');
  const resim = new Image();
  resim.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(kopya))}`;
  await resim.decode();
  return resim;
}

/** Raporu çizer ve PDF olarak döndürür */
export async function raporPdf(p: { baslik: string; altBaslik: string; altBilgi: string; parcalar: RaporParcasi[] }): Promise<Uint8Array<ArrayBuffer>> {
  await Promise.all([document.fonts.load(`400 30px ${YAZI}`, 'ağış'), document.fonts.load(`700 30px ${YAZI}`, 'ağış')]).catch(() => {});

  const sayfalar: HTMLCanvasElement[] = [];
  let c!: CanvasRenderingContext2D;
  let y = 0;
  const yaziTipi = (boy: number, kalin = false) => (c.font = `${kalin ? 700 : 400} ${boy}px ${YAZI}`);
  const yeniSayfa = () => {
    const tuval = document.createElement('canvas');
    tuval.width = EN;
    tuval.height = BOY;
    const baglam = tuval.getContext('2d');
    if (!baglam) throw new Error('Rapor çizilemedi');
    c = baglam;
    c.fillStyle = RENK.kagit;
    c.fillRect(0, 0, EN, BOY);
    c.textBaseline = 'alphabetic';
    sayfalar.push(tuval);
    y = KENAR;
  };
  const yerAc = (boy: number) => {
    if (y + boy > ALT) yeniSayfa();
  };
  const cizgi = (yy: number, renk = RENK.cizgi, kalinlik = 2) => {
    c.fillStyle = renk;
    c.fillRect(KENAR, yy, IC, kalinlik);
  };
  const metinYaz = (metin: string, boy: number, kalin = false, renk = RENK.murekkep) => {
    yaziTipi(boy, kalin);
    for (const s of satirlaraBol(metin, IC, (x) => c.measureText(x).width)) {
      yerAc(boy * 1.45);
      yaziTipi(boy, kalin); // yeni sayfada yazı tipi sıfırlanır
      c.fillStyle = renk;
      c.fillText(s, KENAR, y + boy);
      y += boy * 1.45;
    }
  };

  yeniSayfa();
  metinYaz(p.baslik, 50, true);
  metinYaz(p.altBaslik, 32, false, RENK.soluk);
  y += 14;
  cizgi(y, RENK.mavi, 5);
  y += 30;

  for (const [sira, parca] of p.parcalar.entries()) {
    if (parca.tur === 'baslik') {
      // Başlık sayfanın dibinde tek başına kalmasın
      yerAc(parcaninEnAzYeri(p.parcalar[sira + 1]) + 90);
      y += 22;
      metinYaz(parca.metin, 36, true, RENK.mavi);
      y += 6;
    } else if (parca.tur === 'metin') {
      metinYaz(parca.metin, 28);
      y += 8;
    } else if (parca.tur === 'ozet') {
      const ara = 20;
      const en = (IC - ara * (parca.kutular.length - 1)) / parca.kutular.length;
      yerAc(130);
      parca.kutular.forEach((k, i) => {
        const x = KENAR + i * (en + ara);
        c.strokeStyle = RENK.cizgi;
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(x, y, en, 120, 14);
        c.stroke();
        c.fillStyle = RENK.murekkep;
        yaziTipi(38, true);
        c.fillText(k.deger, x + 22, y + 54, en - 44);
        c.fillStyle = RENK.soluk;
        yaziTipi(25);
        c.fillText(k.etiket, x + 22, y + 94, en - 44);
      });
      y += 140;
    } else if (parca.tur === 'tablo') {
      const enler = parca.oranlar.map((o) => o * IC);
      const satir = (hucreler: string[], kalin: boolean, renk: string) => {
        yaziTipi(26, kalin);
        const bolunmus = hucreler.map((h, i) => satirlaraBol(h, enler[i] - 20, (x) => c.measureText(x).width));
        const boy = Math.max(...bolunmus.map((b) => b.length)) * 36 + 22;
        yerAc(boy);
        yaziTipi(26, kalin);
        c.fillStyle = renk;
        let x = KENAR;
        bolunmus.forEach((satirlar, i) => {
          satirlar.forEach((s, j) => c.fillText(s, x, y + 34 + j * 36));
          x += enler[i];
        });
        y += boy;
        cizgi(y - 2);
      };
      satir(parca.basliklar, true, RENK.soluk);
      for (const s of parca.satirlar) satir(s, false, RENK.murekkep);
      y += 10;
    } else {
      const { width: gx, height: gy } = parca.svg.viewBox.baseVal;
      const en = GRAFIK_EN;
      const boy = (en * gy) / gx;
      const resim = await svgResmi(parca.svg, en, boy);
      yerAc(boy);
      c.drawImage(resim, KENAR, y, en, boy);
      y += boy + 12;
    }
  }

  const jpegler = await Promise.all(
    sayfalar.map(async (tuval, i) => {
      c = tuval.getContext('2d')!;
      cizgi(BOY - 92);
      yaziTipi(23);
      c.fillStyle = RENK.soluk;
      c.fillText(p.altBilgi, KENAR, BOY - 54);
      if (sayfalar.length > 1) {
        const no = `${i + 1} / ${sayfalar.length}`;
        c.fillText(no, EN - KENAR - c.measureText(no).width, BOY - 54);
      }
      const blob = await new Promise<Blob | null>((coz) => tuval.toBlob(coz, 'image/jpeg', 0.9));
      if (!blob) throw new Error('Rapor resmi oluşturulamadı');
      return { jpeg: new Uint8Array(await blob.arrayBuffer()), en: EN, boy: BOY };
    }),
  );
  return jpegPdf(jpegler, `${p.baslik}, ${p.altBaslik}`);
}

function parcaninEnAzYeri(p: RaporParcasi | undefined): number {
  if (p?.tur === 'grafik') return (GRAFIK_EN * p.svg.viewBox.baseVal.height) / p.svg.viewBox.baseVal.width;
  return p?.tur === 'tablo' ? 150 : 60;
}
