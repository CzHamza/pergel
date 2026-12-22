// Android dosyasını üretir:
//   npm run android:apk   → cikti/pergel-deneme.apk (telefona elle kurulan deneme sürümü)
//   npm run android:play  → cikti/pergel.aab (Play Store'a yüklenen dosya; imza için docs/play-store.md)
// (Android Studio kurulu olmalı; JDK olarak onun içindeki kullanılır)
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const play = process.argv.includes('--play');
if (play && !existsSync('android/keystore.properties')) {
  console.error('İmza bilgisi yok: android/keystore.properties. Nasıl hazırlanacağı docs/play-store.md dosyasında.');
  process.exit(1);
}

const windows = process.platform === 'win32';
const jdk = [
  process.env.PERGEL_JDK,
  'C:/Program Files/Android/Android Studio/jbr',
  '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
  '/opt/android-studio/jbr',
].find((y) => y && existsSync(y));
if (!jdk) {
  console.error('JDK 21 ya da üstü bulunamadı. Android Studio kurun ya da PERGEL_JDK ile klasörünü verin.');
  process.exit(1);
}

function calistir(komut, args, cwd) {
  const { status } = spawnSync(komut, args, { cwd, stdio: 'inherit', shell: windows, env: { ...process.env, JAVA_HOME: jdk } });
  if (status !== 0) process.exit(status ?? 1);
}

calistir('npm', ['run', 'android:esitle']);
calistir(windows ? '.\\gradlew.bat' : './gradlew', [play ? ':app:bundleRelease' : ':app:assembleDebug', '--console=plain', '-q'], 'android');
mkdirSync('cikti', { recursive: true });
const [kaynak, hedef] = play ? ['bundle/release/app-release.aab', 'pergel.aab'] : ['apk/debug/app-debug.apk', 'pergel-deneme.apk'];
copyFileSync(join('android/app/build/outputs', kaynak), join('cikti', hedef));
console.log(`Hazır: cikti/${hedef}`);
