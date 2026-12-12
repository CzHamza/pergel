import type { Ogrenci, ProgramSatiri } from '../domain/types';
import { bitisSaati, gunEkle, haftaninGunu } from './tarih';
import { UYGULAMA_ADI } from './uygulama';

const RRULE_GUN = ['', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** iCalendar metin kaçışı */
const kac = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** 75 karakteri geçen satırları RFC 5545'e göre katlar */
function katla(satir: string): string {
  const parcalar: string[] = [];
  let kalan = satir;
  while (kalan.length > 74) {
    parcalar.push(kalan.slice(0, 74));
    kalan = ` ${kalan.slice(74)}`;
  }
  parcalar.push(kalan);
  return parcalar.join('\r\n');
}

const tarihSaat = (t: string, saat: string) => `${t.replace(/-/g, '')}T${saat.replace(':', '')}00`;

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
    if (s.bitis) kural.push(`UNTIL=${s.bitis.replace(/-/g, '')}T235959Z`);
    satirlar.push(
      'BEGIN:VEVENT',
      `UID:${s.id}@pergel`,
      `DTSTAMP:${damga}`,
      `DTSTART;TZID=Europe/Istanbul:${tarihSaat(gun, s.saat)}`,
      `DTEND;TZID=Europe/Istanbul:${tarihSaat(gun, bitisSaati(s.saat, s.sureDk))}`,
      `RRULE:${kural.join(';')}`,
      katla(`SUMMARY:${kac(ad)}`),
      katla(`DESCRIPTION:${kac(`${o.sinif === 'mezun' ? 'Mezun' : `${o.sinif}. sınıf`}${o.veliTelefon ? ` · Veli: ${o.veliTelefon}` : ''}`)}`),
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
export function googleTakvimLinki(p: { baslik: string; tarih: string; saat: string; sureDk: number; haftalik?: boolean; aciklama?: string }): string {
  const bas = tarihSaat(p.tarih, p.saat);
  const bit = tarihSaat(p.tarih, bitisSaati(p.saat, p.sureDk));
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: p.baslik,
    dates: `${bas}/${bit}`,
    ctz: 'Europe/Istanbul',
  });
  if (p.aciklama) q.set('details', p.aciklama);
  if (p.haftalik) q.set('recur', `RRULE:FREQ=WEEKLY;BYDAY=${RRULE_GUN[haftaninGunu(p.tarih)]}`);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
