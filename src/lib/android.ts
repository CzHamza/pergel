/**
 * Android uygulamasının telefonla konuşan kısmı (Capacitor). Yalnızca `yerel()` üzerinden yüklenir.
 */
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { LocalNotifications, type ActionPerformed } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { gununDersleri } from '../domain/program';
import type { Hatirlatma } from '../domain/hatirlatma';
import { islemler, useDepo } from '../store/depo';
import { useHatirlatmaDurumu } from '../store/hatirlatmaDurumu';
import { hatirlaticiYap } from './hatirlatici';
import { git, mevcutYol } from './rota';
import { yedektenYukle } from './yedek';

/** android/app/src/main/java/.../YerelPlugin.java */
interface YerelEklenti {
  durum(): Promise<{ kisitli: boolean }>;
  ayarAc(p: { sayfa: 'bildirim' | 'uygulama' }): Promise<void>;
  yazdir(p: { baslik: string }): Promise<void>;
  dosyaAc(p: { adres: string; tur: string }): Promise<void>;
  addListener(olay: 'dosyaGeldi', f: (p: { metin: string }) => void): Promise<PluginListenerHandle>;
}
const Yerel = registerPlugin<YerelEklenti>('Yerel');

const KANAL = 'dersler';
const DERS_SONU_DUGMELERI = 'ders-sonu';
const SON_BILDIRIM_ANAHTARI = 'pergel:son-bildirim';
const DENEME_ID = 1;

// ---------- Hatırlatmalar ----------

const izinVar = async () => (await LocalNotifications.checkPermissions()).display === 'granted';

async function kesinMi(): Promise<boolean> {
  try {
    return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
  } catch {
    return true; // Bu ayarın olmadığı yerde (ör. tarayıcıda deneme) sorulacak bir şey de yok
  }
}

const bildirim = (h: Hatirlatma, kesin: boolean) => ({
  id: h.id,
  title: h.baslik,
  body: h.metin,
  channelId: KANAL,
  autoCancel: true,
  // Uyku kipinde de gelsin. "Kesin" yalnızca izin varken istenir: yoksa eklenti her kayıtta ayar sayfası açardı.
  schedule: { at: h.zaman, allowWhileIdle: true },
  isExactNotification: kesin,
  actionTypeId: h.tur === 'sonra' ? DERS_SONU_DUGMELERI : undefined,
  extra: { ders: h.ders, tarih: h.tarih, tur: h.tur },
});

const numaralar = (idler: number[]) => ({ notifications: idler.map((id) => ({ id })) });

const hatirlatici = hatirlaticiYap(
  {
    izinVar,
    kesinMi,
    kayitlilar: async () => (await LocalNotifications.getPending()).notifications.map((n) => n.id),
    gorunenler: async () => (await LocalNotifications.getDeliveredNotifications()).notifications.map((n) => n.id),
    kur: async (plan, kesin) => {
      await LocalNotifications.schedule({ notifications: plan.map((h) => bildirim(h, kesin)) });
    },
    iptal: (idler) => LocalNotifications.cancel(numaralar(idler)),
    kaldir: (idler) => LocalNotifications.removeDeliveredNotificationsById({ ids: idler }),
  },
  () => useDepo.getState().veri,
);

async function esitle() {
  try {
    await hatirlatici.esitle();
    useHatirlatmaDurumu.setState({ hata: false });
  } catch (e) {
    console.error('Hatırlatmalar kurulamadı', e);
    useHatirlatmaDurumu.setState({ hata: true });
  }
}

/** İzinleri telefondan yeniden okur (kullanıcı ayarlardan dönmüş olabilir) ve hatırlatmaları günceller */
async function yenile() {
  const [izin, kesin, kisitli] = await Promise.all([
    izinVar(),
    kesinMi(),
    Yerel.durum().then((d) => d.kisitli, () => false),
  ]);
  useHatirlatmaDurumu.setState({ hazir: true, izin, kesin, kisitli });
  await esitle();
}

/** Bildirim iznini sorar. Android iki kere reddedilince bir daha sormaz; o zaman da false döner. */
export async function izinIste(): Promise<boolean> {
  const izin = (await LocalNotifications.requestPermissions()).display === 'granted';
  await yenile();
  return izin;
}

/** "Alarmlar ve hatırlatıcılar" ayar sayfasını açar, dönünce sonucu verir */
export async function kesinIzinIste(): Promise<boolean> {
  await LocalNotifications.changeExactNotificationSetting();
  await yenile();
  return useHatirlatmaDurumu.getState().kesin;
}

export const ayarAc = (sayfa: 'bildirim' | 'uygulama') => Yerel.ayarAc({ sayfa });

/** Birkaç saniye sonra gelen deneme bildirimi: gerçek hatırlatmalarla aynı yoldan kurulur */
export async function denemeBildirimi() {
  const kesin = await kesinMi();
  await LocalNotifications.schedule({
    notifications: [
      {
        id: DENEME_ID,
        title: 'Hatırlatmalar çalışıyor',
        body: 'Ders hatırlatmaları böyle gelecek.',
        channelId: KANAL,
        autoCancel: true,
        schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true },
        isExactNotification: kesin,
      },
    ],
  });
}

/** Bildirime ya da üstündeki düğmeye dokunuldu */
function bildirimeDokunuldu({ actionId, notification }: ActionPerformed) {
  const { ders, tarih, tur } = (notification.extra ?? {}) as { ders?: string; tarih?: string; tur?: string };
  if (!ders || !tarih) return;
  // Uygulama son uygulamalar listesinden açılınca Android aynı dokunuşu yeniden verebilir
  const kimlik = `${notification.id}|${String(notification.schedule?.at)}|${actionId}`;
  if (localStorage.getItem(SON_BILDIRIM_ANAHTARI) === kimlik) return;
  localStorage.setItem(SON_BILDIRIM_ANAHTARI, kimlik);

  const { veri, bildir } = useDepo.getState();
  if (tur === 'once') {
    // Yarım kalmış bir form varsa kaybolmasın: yalnızca ana sayfalardan Bugün'e geçilir
    if (/^\/(hafta|ogrenciler|odemeler|kocluk)$/.test(mevcutYol())) git('/bugun', { degistir: true });
    return;
  }
  // Günü geçmiş ders de "planlı" görünsün diye dersin kendi günü bugün sayılır
  const olay = gununDersleri(veri, tarih, tarih).find((o) => o.anahtar === ders);
  if (!olay) return bildir('Bu ders artık programda yok.');
  const ad = veri.ogrenciler.find((o) => o.id === olay.ogrenciId)?.ad ?? 'Öğrenci';
  if (actionId === 'yapildi') {
    if (olay.durum === 'planli') islemler.dersKaydet(olay, { durum: 'yapildi' }, `${ad}: ders yapıldı`);
    else bildir(`${ad}: bu ders zaten işaretlenmiş.`);
    return;
  }
  useHatirlatmaDurumu.setState({ acilacakDers: { olay, adim: actionId === 'iptal' && olay.durum === 'planli' ? 'yapilmadi' : 'ana' } });
}

// ---------- Paylaşma, yazdırma, dosya ----------

const PAYLASIM_KLASORU = 'paylasim';

const base64 = (icerik: BlobPart) =>
  new Promise<string>((coz, reddet) => {
    const r = new FileReader();
    r.onload = () => coz(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reddet(r.error);
    r.readAsDataURL(new Blob([icerik]));
  });

/** Dosyayı geçici klasöre yazar; önceki paylaşımdan kalanlar silinir */
async function geciciDosya(ad: string, icerik: BlobPart): Promise<string> {
  await Filesystem.rmdir({ path: PAYLASIM_KLASORU, directory: Directory.Cache, recursive: true }).catch(() => {});
  const { uri } = await Filesystem.writeFile({
    path: `${PAYLASIM_KLASORU}/${ad}`,
    directory: Directory.Cache,
    data: await base64(icerik),
    recursive: true,
  });
  return uri;
}

export async function paylas(p: { dosyaAdi: string; icerik: BlobPart; tur: string; baslik: string; metin?: string }): Promise<'paylasildi' | 'vazgecildi'> {
  const adres = await geciciDosya(p.dosyaAdi, p.icerik);
  // Takvim dosyası paylaşılmaz, doğrudan takvim uygulamasında açılır
  if (p.tur === 'text/calendar') {
    try {
      await Yerel.dosyaAc({ adres, tur: p.tur });
      return 'paylasildi';
    } catch {
      /* takvim uygulaması yoksa paylaşma listesi açılır */
    }
  }
  try {
    await Share.share({ title: p.baslik, text: p.metin, files: [adres], dialogTitle: p.baslik });
    return 'paylasildi';
  } catch (e) {
    if (/cancel/i.test((e as Error).message)) return 'vazgecildi';
    throw e;
  }
}

export function yazdir(baslik: string) {
  // WebView, tarayıcının verdiği hazır kenar boşluğunu vermez
  if (!document.getElementById('yazdirma-boslugu')) {
    const stil = document.createElement('style');
    stil.id = 'yazdirma-boslugu';
    stil.textContent = '@page { margin: 12mm; }';
    document.head.append(stil);
  }
  return Yerel.yazdir({ baslik });
}

// ---------- Başlangıç ----------

export async function baslat() {
  await App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) history.back();
    else void App.minimizeApp();
  });

  await Yerel.addListener('dosyaGeldi', async ({ metin }) => {
    const hata = await yedektenYukle(metin);
    if (hata) useDepo.getState().bildir(hata, 'hata');
  }).catch(() => {});

  await LocalNotifications.createChannel({
    id: KANAL,
    name: 'Ders hatırlatmaları',
    description: 'Dersten önce ve ders bitince gelen bildirimler',
    importance: 4,
    visibility: 0,
    vibration: true,
  }).catch(() => {});
  await LocalNotifications.registerActionTypes({
    types: [
      {
        id: DERS_SONU_DUGMELERI,
        actions: [
          { id: 'yapildi', title: 'Yapıldı' },
          { id: 'iptal', title: 'İptal / ertele' },
        ],
      },
    ],
  }).catch(() => {});
  await LocalNotifications.addListener('localNotificationActionPerformed', bildirimeDokunuldu);

  // Her değişiklikten sonra; art arda gelen değişiklikler tek seferde işlenir
  let bekleyen: number | undefined;
  const hemen = () => {
    window.clearTimeout(bekleyen);
    bekleyen = undefined;
    void esitle();
  };
  useDepo.subscribe((s, onceki) => {
    if (s.veri === onceki.veri) return;
    window.clearTimeout(bekleyen);
    bekleyen = window.setTimeout(hemen, 300);
  });
  await App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) void yenile();
    else if (bekleyen !== undefined) hemen();
  });
  await yenile();
}
