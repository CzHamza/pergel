/**
 * Türkçe ek uyumu: mesajlarda "Ali'nin", "Can'ın", "saat 15:00'te", "18:30'a" gibi
 * doğru ekleri üretmek için küçük yardımcılar.
 */

const KALIN = 'aıou';
const INCE = 'eiöü';
const SESLI = KALIN + INCE + 'âîû';
const SERT = 'fstkçşhp';

function sonSesli(kelime: string): string {
  const k = kelime.toLocaleLowerCase('tr-TR');
  for (let i = k.length - 1; i >= 0; i--) {
    const h = k[i];
    if (SESLI.includes(h)) return h === 'â' ? 'a' : h === 'î' ? 'i' : h === 'û' ? 'u' : h;
  }
  return 'e';
}

function sonHarf(kelime: string): string {
  const k = kelime.toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşüâîû]/g, '');
  return k.at(-1) ?? '';
}

const kalinMi = (kelime: string) => KALIN.includes(sonSesli(kelime));
const sesliyleBiterMi = (kelime: string) => SESLI.includes(sonHarf(kelime));
const sertleBiterMi = (kelime: string) => SERT.includes(sonHarf(kelime));

/** 4'lü uyum ünlüsü: ı, i, u, ü */
function dortluUnlu(kelime: string): string {
  const v = sonSesli(kelime);
  if (v === 'a' || v === 'ı') return 'ı';
  if (v === 'e' || v === 'i') return 'i';
  if (v === 'o' || v === 'u') return 'u';
  return 'ü';
}

/** İlgi eki: Ali -> Ali'nin, Can -> Can'ın, Yusuf -> Yusuf'un */
export function ilgiEki(kelime: string): string {
  const u = dortluUnlu(kelime);
  return sesliyleBiterMi(kelime) ? `n${u}n` : `${u}n`;
}

/** Bulunma eki: de/da/te/ta */
export function bulunmaEki(kelime: string): string {
  const d = sertleBiterMi(kelime) ? 't' : 'd';
  return `${d}${kalinMi(kelime) ? 'a' : 'e'}`;
}

/** Yönelme eki: e/a/ye/ya */
export function yonelmeEki(kelime: string): string {
  const u = kalinMi(kelime) ? 'a' : 'e';
  return sesliyleBiterMi(kelime) ? `y${u}` : u;
}

/** Özel ad + ilgi eki: "Ali'nin" */
export function adinin(ad: string): string {
  return `${ad}'${ilgiEki(ad)}`;
}

const BIRLER = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const ONLAR = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli'];

/** Sayının okunuşundaki son kelime: 15 -> 'beş', 30 -> 'otuz', 0 -> 'sıfır' */
export function sayininSonKelimesi(n: number): string {
  const s = Math.abs(Math.trunc(n)) % 100;
  if (s === 0) return Math.abs(n) >= 100 ? 'yüz' : 'sıfır';
  if (s % 10 !== 0) return BIRLER[s % 10];
  return ONLAR[s / 10] ?? 'on';
}

/** 'HH:MM' saatin okunuşundaki son kelime: '17:00' -> 'yedi', '16:30' -> 'otuz' */
function saatinSonKelimesi(saat: string): string {
  const [h, m] = saat.split(':').map(Number);
  return sayininSonKelimesi(m ? m : h);
}

/** '15:00' -> "15:00'te", '17:00' -> "17:00'de", '16:30' -> "16:30'da" */
export function saatte(saat: string): string {
  return `${saat}'${bulunmaEki(saatinSonKelimesi(saat))}`;
}

/** '15:00' -> "15:00'teki" */
export function saattekiDers(saat: string): string {
  return `${saatte(saat)}ki`;
}

/** '18:00' -> "18:00'e", '16:30' -> "16:30'a", '19:00' -> "19:00'a", '20:00' -> "20:00'ye" */
export function saate(saat: string): string {
  return `${saat}'${yonelmeEki(saatinSonKelimesi(saat))}`;
}
