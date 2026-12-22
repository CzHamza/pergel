import type { ISODate, Ogrenci, ProgramSatiri, Tatil } from '../domain/types';
import { sinifYazi } from '../domain/ogrenci';
import { bitisSaati, dakikaya, gunEkle, haftaninGunu, tarihAraligi } from './tarih';
import { UYGULAMA_ADI } from './uygulama';

const RRULE_GUN = ['', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** iCalendar metin kaçışı */
const kac = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

const baytSayisi = (s: string) => new TextEncoder().encode(s).length;

/** 75 baytı geçen satırları RFC 5545'e göre katlar (Türkçe harfler 2 bayttır) */
function katla(satir: string): string {
  const parcalar: string[] = [];
  let parca = '';
  let bayt = 0;
  for (const harf of satir) {
    const b = baytSayisi(harf);
    if (bayt + b > 74) {
      parcalar.push(parca);
      parca = ' ';
      bayt = 1;
    }
    parca += harf;
    bayt += b;
  }
  parcalar.push(parca);
  return parcalar.join('\r\n');
}

const tarihSaat = (t: string, saat: string) => `${t.replace(/-/g, '')}T${saat.replace(':', '')}00`;

/** Dersin bittiği an; gece yarısını geçen ders ertesi gün biter */
const bitisTarihSaat = (t: string, saat: string, sureDk: number) =>
  tarihSaat(gunEkle(t, Math.floor((dakikaya(saat) + sureDk) / 1440)), bitisSaati(saat, sureDk));

/** Tekrarın son anı: bitiş gününün sonu (UTC+3 -> UTC) */
const tekrarSonu = (bitis: ISODate) => `UNTIL=${bitis.replace(/-/g, '')}T205959Z`;

/** Programdaki ilk gerçek ders günü (başlangıçtan sonraki ilk uygun hafta günü) */
function ilkGun(s: ProgramSatiri, enErken: string): string {
  let t = s.baslangic > enErken ? s.baslangic : enErken;
  for (let i = 0; i < 7 && haftaninGunu(t) !== s.gun; i++) t = gunEkle(t, 1);
  return t;
}

/**
 * Haftalık programı telefon takvimine eklenebilecek .ics dosyasına çevirir.
 * Her ders haftalık tekrar eder ve 30 dakika önce hatırlatma içerir.
 * Türkiye'de yaz saati uygulaması olmadığı için Europe/Istanbul sabit UTC+3'tür.
 */
export function programIcs(p: {
  program: ProgramSatiri[];
  ogrenciler: Ogrenci[];
  bugunT: string;
  /** Tatil günlerine denk gelen dersler takvime yazılmaz */
  tatiller?: Tatil[];
  hatirlatmaDk?: number;
}): string {
  const hatirlatma = p.hatirlatmaDk ?? 30;
  const damga = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const satirlar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${UYGULAMA_ADI}//TR`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Özel Dersler',
    'X-WR-TIMEZONE:Europe/Istanbul',
    'BEGIN:VTIMEZONE',
    'TZID:Europe/Istanbul',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0300',
    'TZOFFSETTO:+0300',
    'TZNAME:+03',
    'END:STANDARD',
    'END:VTIMEZONE',
  ];
  for (const s of p.program) {
    if (s.bitis && s.bitis < p.bugunT) continue;
    const o = p.ogrenciler.find((x) => x.id === s.ogrenciId);
    if (!o || o.ayrilisTarihi) continue;
    const gun = ilkGun(s, gunEkle(p.bugunT, -6));
    const ad = s.tur === 'kocluk' ? `Koçluk: ${o.ad}` : `Ders: ${o.ad}`;
    const kural = [`FREQ=WEEKLY`, `BYDAY=${RRULE_GUN[s.gun]}`];
    if (s.bitis) kural.push(tekrarSonu(s.bitis));
    const tatilGunleri = (p.tatiller ?? [])
      .flatMap((t) => (t.bit < gun ? [] : tarihAraligi(t.bas > gun ? t.bas : gun, t.bit)))
      .filter((t) => haftaninGunu(t) === s.gun && (!s.bitis || t <= s.bitis));
    satirlar.push(
      'BEGIN:VEVENT',
      `UID:${s.id}@pergel`,
      `DTSTAMP:${damga}`,
      `DTSTART;TZID=Europe/Istanbul:${tarihSaat(gun, s.saat)}`,
      `DTEND;TZID=Europe/Istanbul:${bitisTarihSaat(gun, s.saat, s.sureDk)}`,
      `RRULE:${kural.join(';')}`,
      ...[...new Set(tatilGunleri)].map((t) => `EXDATE;TZID=Europe/Istanbul:${tarihSaat(t, s.saat)}`),
      katla(`SUMMARY:${kac(ad)}`),
      katla(`DESCRIPTION:${kac(`${sinifYazi(o)}${o.veliTelefon ? ` · Veli: ${o.veliTelefon}` : ''}`)}`),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      katla(`DESCRIPTION:${kac(`${ad} ${hatirlatma} dakika sonra`)}`),
      `TRIGGER:-PT${hatirlatma}M`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  satirlar.push('END:VCALENDAR');
  return satirlar.join('\r\n') + '\r\n';
}

/** Tek bir ders için Google Takvim "etkinlik ekle" bağlantısı (haftalık tekrar dahil) */
export function googleTakvimLinki(p: { baslik: string; tarih: string; saat: string; sureDk: number; haftalik?: boolean; bitis?: ISODate; aciklama?: string }): string {
  const bas = tarihSaat(p.tarih, p.saat);
  const bit = bitisTarihSaat(p.tarih, p.saat, p.sureDk);
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: p.baslik,
    dates: `${bas}/${bit}`,
    ctz: 'Europe/Istanbul',
  });
  if (p.aciklama) q.set('details', p.aciklama);
  if (p.haftalik) q.set('recur', `RRULE:FREQ=WEEKLY;BYDAY=${RRULE_GUN[haftaninGunu(p.tarih)]}${p.bitis ? `;${tekrarSonu(p.bitis)}` : ''}`);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
