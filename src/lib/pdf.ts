/**
 * Resimlerden PDF yapar: her JPEG bir A4 sayfası olur. Yazılar resmin içinde olduğu için
 * Türkçe harfler ve yazı tipi her telefonda aynı görünür; ek kütüphane gerekmez.
 */
export function jpegPdf(sayfalar: { jpeg: Uint8Array; en: number; boy: number }[], baslik: string): Uint8Array<ArrayBuffer> {
  const EN = 595;
  const BOY = 842;
  const kodla = new TextEncoder();
  const parcalar: Uint8Array[] = [];
  let konum = 0;
  const yaz = (p: string | Uint8Array) => {
    const b = typeof p === 'string' ? kodla.encode(p) : p;
    parcalar.push(b);
    konum += b.length;
  };
  const konumlar: number[] = [];
  const nesne = (no: number, ...icerik: (string | Uint8Array)[]) => {
    konumlar[no] = konum;
    yaz(`${no} 0 obj\n`);
    icerik.forEach(yaz);
    yaz('\nendobj\n');
  };
  // Başlık UTF-16BE onaltılık yazılır (Türkçe harfler için)
  const onaltilik = [...`\uFEFF${baslik}`].flatMap((h) => h.split('')).map((h) => h.charCodeAt(0).toString(16).padStart(4, '0')).join('');

  yaz('%PDF-1.4\n');
  nesne(1, '<< /Type /Catalog /Pages 2 0 R /Lang (tr-TR) >>');
  nesne(2, `<< /Type /Pages /Count ${sayfalar.length} /Kids [${sayfalar.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`);
  nesne(3, `<< /Title <${onaltilik}> >>`);
  sayfalar.forEach((s, i) => {
    const no = 4 + i * 3;
    const cizim = `q ${EN} 0 0 ${BOY} 0 0 cm /R Do Q`;
    nesne(no, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${EN} ${BOY}] /Resources << /XObject << /R ${no + 2} 0 R >> >> /Contents ${no + 1} 0 R >>`);
    nesne(no + 1, `<< /Length ${cizim.length} >>\nstream\n${cizim}\nendstream`);
    nesne(
      no + 2,
      `<< /Type /XObject /Subtype /Image /Width ${s.en} /Height ${s.boy} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${s.jpeg.length} >>\nstream\n`,
      s.jpeg,
      '\nendstream',
    );
  });
  const tablo = konum;
  const adet = 4 + sayfalar.length * 3;
  yaz(`xref\n0 ${adet}\n0000000000 65535 f \n`);
  for (let i = 1; i < adet; i++) yaz(`${String(konumlar[i]).padStart(10, '0')} 00000 n \n`);
  yaz(`trailer\n<< /Size ${adet} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${tablo}\n%%EOF\n`);

  const sonuc = new Uint8Array(konum);
  let i = 0;
  for (const p of parcalar) {
    sonuc.set(p, i);
    i += p.length;
  }
  return sonuc;
}
