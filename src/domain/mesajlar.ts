import type { Deneme, DersTuru, HaftalikHedef, HHMM, ISODate, Ogrenci } from './types';
import { bugun, gunFarki, GUN_ADLARI, haftaninGunu, kisaTarih, uzunTarih } from '../lib/tarih';
import { iletisim } from './ogrenci';
import { tl } from '../lib/para';
import { netYazi, toplamNet } from './kocluk';
import type { CalismaAraligi } from './program';
import { adinin, saate, saattekiDers } from '../lib/turkce';

/**
 * WhatsApp ile veliye/öğrenciye gönderilecek hazır mesajlar.
 * Öğretmen göndermeden önce WhatsApp'ta metni değiştirebilir.
 */

const imza = (ogretmen: string) => (ogretmen ? `\n\n${ogretmen}` : '');
const ilkAd = (ad: string) => ad.trim().split(/\s+/)[0] ?? ad;
/** Veli numarası yoksa mesaj öğrencinin kendisine gider; ondan üçüncü kişi gibi söz edilmez */
const ogrenciyeMi = (o: Ogrenci) => iletisim(o)?.kime === 'ogrenci';
const selam = (o: Ogrenci) =>
  ogrenciyeMi(o) ? `Merhaba ${ilkAd(o.ad)},` : o.veliAdi ? `Merhaba ${o.veliAdi},` : 'Merhaba,';

/** 'Bugün' / 'Dün' / 'Yarın' ya da '8 Aralık Salı günü' */
function hangiGun(t: ISODate, bugunT: ISODate): string {
  const fark = gunFarki(bugunT, t);
  if (fark === 0) return 'Bugün';
  if (fark === -1) return 'Dün';
  if (fark === 1) return 'Yarın';
  return `${uzunTarih(t)} günü`;
}

/** Mesajın sonuna günün saatine uygun iyi dilek */
function iyiDilek(saat = new Date().getHours()): string {
  return saat >= 17 || saat < 5 ? 'İyi akşamlar dilerim.' : 'İyi günler dilerim.';
}

export function dersSonrasiMesaji(p: {
  ogrenci: Ogrenci;
  ogretmen: string;
  konu?: string;
  odev?: string;
  not?: string;
  /** Dersin günü; verilmezse bugün */
  tarih?: ISODate;
  tur?: DersTuru;
  bugunT?: ISODate;
  /** Mesajın yazıldığı saat (0-23); verilmezse şimdiki saat */
  saat?: number;
}): string {
  const bugunT = p.bugunT ?? bugun();
  const kiminle = ogrenciyeMi(p.ogrenci) ? '' : ` ${ilkAd(p.ogrenci.ad)} ile`;
  const satirlar = [
    selam(p.ogrenci),
    `${hangiGun(p.tarih ?? bugunT, bugunT)}${kiminle} ${p.tur === 'kocluk' ? 'koçluk görüşmemizi' : 'dersimizi'} yaptık.`,
  ];
  if (p.konu) satirlar.push(`İşlediğimiz konu: ${p.konu}`);
  if (p.odev) satirlar.push(`Ödevi: ${p.odev}`);
  if (p.not) satirlar.push(p.not);
  satirlar.push(iyiDilek(p.saat));
  return satirlar.join('\n') + imza(p.ogretmen);
}

export function odemeHatirlatmaMesaji(p: { ogrenci: Ogrenci; ogretmen: string; tutar: number; aciklama?: string }): string {
  return (
    [
      selam(p.ogrenci),
      `${ogrenciyeMi(p.ogrenci) ? 'Ders' : `${adinin(ilkAd(p.ogrenci.ad))} ders`} ücretiyle ilgili küçük bir hatırlatma yapmak istedim.`,
      `Ödenmemiş tutar: ${tl(p.tutar)}${p.aciklama ? ` (${p.aciklama})` : ''}`,
      'Müsait olduğunuzda gönderebilirseniz sevinirim. Teşekkür ederim.',
    ].join('\n') + imza(p.ogretmen)
  );
}

export function odemeAlindiMesaji(p: { ogrenci: Ogrenci; ogretmen: string; tutar: number; tarih: ISODate }): string {
  return (
    [
      selam(p.ogrenci),
      `${kisaTarih(p.tarih)} tarihli ${tl(p.tutar)} ödemenizi aldım. Teşekkür ederim.`,
    ].join('\n') + imza(p.ogretmen)
  );
}

export function dersDegisikligiMesaji(p: {
  ogrenci: Ogrenci;
  ogretmen: string;
  eskiTarih: ISODate;
  eskiSaat: HHMM;
  yeniTarih: ISODate;
  yeniSaat: HHMM;
}): string {
  return (
    [
      selam(p.ogrenci),
      `${uzunTarih(p.eskiTarih)} saat ${saattekiDers(p.eskiSaat)} dersimizi ${uzunTarih(p.yeniTarih)} saat ${saate(p.yeniSaat)} alıyoruz.`,
      'Uygun değilse lütfen bana yazın.',
    ].join('\n') + imza(p.ogretmen)
  );
}

export function dersIptalMesaji(p: { ogrenci: Ogrenci; ogretmen: string; tarih: ISODate; saat: HHMM; telafiVar: boolean }): string {
  return (
    [
      selam(p.ogrenci),
      `${uzunTarih(p.tarih)} saat ${saattekiDers(p.saat)} dersimizi yapamayacağız.`,
      p.telafiVar ? 'Telafi dersi için uygun bir gün birlikte belirleyelim.' : '',
      'Anlayışınız için teşekkür ederim.',
    ]
      .filter(Boolean)
      .join('\n') + imza(p.ogretmen)
  );
}

export function dersHatirlatmaMesaji(p: { ogrenci: Ogrenci; ogretmen: string; tarih: ISODate; saat: HHMM; bugunT?: ISODate }): string {
  return (
    [
      selam(p.ogrenci),
      `${hangiGun(p.tarih, p.bugunT ?? bugun())} saat ${saattekiDers(p.saat)} dersimizi hatırlatmak istedim. Görüşmek üzere.`,
    ].join('\n') + imza(p.ogretmen)
  );
}

export function haftalikKoclukRaporu(p: {
  ogrenci: Ogrenci;
  ogretmen: string;
  sonDeneme?: Deneme;
  oncekiDeneme?: Deneme;
  hedefler: HaftalikHedef[];
  not?: string;
}): string {
  const satirlar = [
    selam(p.ogrenci),
    ogrenciyeMi(p.ogrenci) ? 'Bu haftaki koçluk özeti:' : `${adinin(ilkAd(p.ogrenci.ad))} bu haftaki koçluk özeti:`,
  ];
  if (p.sonDeneme) {
    const son = toplamNet(p.sonDeneme);
    let deneme = `• Son deneme (${p.sonDeneme.tur}, ${kisaTarih(p.sonDeneme.tarih)}): ${netYazi(son)} net`;
    if (p.oncekiDeneme) {
      const fark = Math.round((son - toplamNet(p.oncekiDeneme)) * 100) / 100;
      if (fark > 0) deneme += ` (bir öncekine göre ${netYazi(fark)} net artış)`;
      else if (fark < 0) deneme += ` (bir öncekine göre ${netYazi(-fark)} net düşüş)`;
      else deneme += ' (bir öncekiyle aynı)';
    }
    satirlar.push(deneme);
  }
  if (p.hedefler.length) {
    const tamam = p.hedefler.filter((h) => h.tamam).length;
    satirlar.push(`• Haftalık görevler: ${p.hedefler.length} görevden ${tamam} tanesi tamamlandı`);
    const soru = p.hedefler.reduce((t, h) => t + (h.cozulenSoru ?? 0), 0);
    if (soru > 0) satirlar.push(`• Bu hafta çözülen soru: ${soru}`);
    const eksik = p.hedefler.filter((h) => !h.tamam).map((h) => h.metin);
    if (eksik.length) satirlar.push(`• Devam eden: ${eksik.join(', ')}`);
  }
  if (p.not) satirlar.push(p.not);
  satirlar.push('Sorularınız olursa yazabilirsiniz.');
  return satirlar.join('\n') + imza(p.ogretmen);
}

/** Aylık gelişim raporu (PDF) paylaşılırken yanında giden kısa yazı */
export function gelisimRaporuMesaji(p: { ogrenci: Ogrenci; ogretmen: string; ayAdi: string }): string {
  return (
    [
      selam(p.ogrenci),
      `${ogrenciyeMi(p.ogrenci) ? '' : `${adinin(ilkAd(p.ogrenci.ad))} `}${p.ayAdi} ayı gelişim raporunu gönderiyorum. Sorularınız olursa yazabilirsiniz.`,
    ].join('\n') + imza(p.ogretmen)
  );
}

export function bosSaatlerMesaji(p: {
  ogretmen: string;
  gunler: { tarih: ISODate; araliklar: CalismaAraligi[] }[];
}): string {
  const satirlar = ['Merhaba,', 'Ders için uygun olduğum saatler:'];
  for (const g of p.gunler) {
    if (!g.araliklar.length) continue;
    satirlar.push(`• ${GUN_ADLARI[haftaninGunu(g.tarih)]}: ${g.araliklar.map((a) => `${a.bas}–${a.bit}`).join(', ')}`);
  }
  return satirlar.join('\n') + imza(p.ogretmen);
}

/** Velinin istediği zaman gönderilebilecek hesap özeti (yapılan dersler ve ödenmemiş tutar) */
export function hesapOzetiMesaji(p: {
  ogrenci: Ogrenci;
  ogretmen: string;
  ayAdi: string;
  dersSayisi: number;
  saatYazi: string;
  tarihler: string[];
  bakiye: number;
}): string {
  const satirlar = [
    selam(p.ogrenci),
    `${ogrenciyeMi(p.ogrenci) ? '' : `${adinin(ilkAd(p.ogrenci.ad))} `}${p.ayAdi} ayı ders özeti:`,
  ];
  if (p.dersSayisi > 0) {
    satirlar.push(`• Yapılan ders: ${p.dersSayisi} (${p.saatYazi})`);
    if (p.tarihler.length) satirlar.push(`• Tarihler: ${p.tarihler.join(', ')}`);
  } else {
    satirlar.push('• Bu ay henüz ders yapılmadı.');
  }
  satirlar.push(p.bakiye > 0 ? `• Ödenmemiş tutar: ${tl(p.bakiye)}` : '• Ödenmemiş tutar yok, teşekkür ederim.');
  return satirlar.join('\n') + imza(p.ogretmen);
}

/** Öğrenciye bu haftanın hedef listesi */
export function haftalikHedefMesaji(p: { ogrenci: Ogrenci; ogretmen: string; hedefler: HaftalikHedef[] }): string {
  const satirlar = [`Merhaba ${ilkAd(p.ogrenci.ad)},`, 'Bu haftaki görevlerin:'];
  for (const h of p.hedefler) satirlar.push(`${h.tamam ? '✅' : '▫️'} ${h.metin}${h.hedefSoru ? ` (${h.hedefSoru} soru)` : ''}`);
  satirlar.push('Kolay gelsin, başarabilirsin!');
  return satirlar.join('\n') + imza(p.ogretmen);
}
