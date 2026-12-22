# Pergel'i Android uygulaması olarak kurmak

Android uygulaması internet sitesindeki Pergel ile aynıdır. Farkı şudur: **derslerden önce ve ders bitince telefona bildirim gönderir.**

> **Önemli:** İki Pergel birbirinin bilgilerini görmez. Öğrenciler yeni uygulamaya yedek dosyasıyla taşınır (2. bölüm). Taşıma bitip kontrol edilene kadar eski Pergel'i **silmeyin**.

## 1. Kurulum

1. `cikti/pergel-deneme.apk` dosyasını telefona gönderin (WhatsApp, Google Drive ya da USB kablosu).
2. Telefonda dosyaya dokunun. Telefon "bilinmeyen uygulama" izni isterse açılan sayfada izin verin ve geri dönün.
3. **Yükle**'ye dokunun. Google Play Protect uyarırsa **Yine de yükle**'yi seçin. Uygulama Play Store'dan gelmediği için bu uyarı normaldir.

Samsung telefonda kurulum engellenirse: **Ayarlar → Güvenlik ve gizlilik → Otomatik Engelleyici**'yi kapatın, kurulumdan sonra yeniden açın.

Telefonda Android 8 ya da üstü olmalı. Uygulamanın adı **Pergel Deneme** olarak görünür.

## 2. Öğrencileri taşımak

1. **Eski** Pergel'i açın, **Ayarlar**'a girin, **Yedek al ve gönder**'e dokunun.
2. Açılan listede **Pergel Deneme** simgesine dokunun. Altında **Yedeği yükle** yazar. Görünmüyorsa listeyi yukarı kaydırın.
3. Yeni uygulama açılır ve yedekte kaç öğrenci olduğunu yazar. **Evet, geri yükle**'ye dokunun.
4. Öğrencileri, ders saatlerini ve borçları eski Pergel ile karşılaştırın.
5. Doğruysa bundan sonra yalnızca yeni uygulamayı kullanın. Karışmasın diye eski simgeyi ana ekrandan kaldırın.

Listede Pergel çıkmazsa: yedeği kendinize WhatsApp'tan gönderin, dosyayı telefona indirin. Yeni uygulamanın ilk sayfasında **Yedekten geri yükle**'ye dokunup dosyayı seçin.

## 3. Hatırlatmaları açmak

1. **Bugün** sayfasında **Evet, haber ver**'e dokunun, telefonun sorusuna **İzin ver** deyin.
2. "Son bir adım" penceresinde **Ayarı aç**'a dokunun, açılan sayfadaki düğmeyi açıp geri dönün. Bu izin olmadan hatırlatmalar bir saate kadar gecikebilir.
3. **Ayarlar → Ders hatırlatmaları → Hatırlatma gelmiyor mu? → Deneme bildirimi gönder** ile deneyin. Birkaç saniye içinde bildirim gelir.

Hatırlatma süresi (15, 30, 45 dakika ya da 1 saat) aynı bölümden seçilir. Bildirimler kapatılabilir.

**Hatırlatma gelmiyorsa** neden çoğunlukla pil tasarrufudur. Aynı bölümde **Telefon ayarını aç → Pil → Kısıtlanmamış**'ı seçin. Samsung'da ayrıca **Ayarlar → Pil → Arka plan kullanım sınırları** içindeki "uyuyan uygulamalar" listesinde Pergel olmamalı.

Bilinmesi gerekenler:

- Hatırlatmalar 5 hafta ilerisi için kurulur ve uygulama her açıldığında yenilenir. Uygulama 5 hafta hiç açılmazsa hatırlatma kesilir.
- Telefon yeniden başlatılınca hatırlatmalar kendiliğinden yeniden kurulur.
- Telefon ayarlarından **Durmaya zorla** denirse Android bütün hatırlatmaları siler. Pergel'i bir kere açmak yeterlidir.

## 4. Yeni sürüm kurmak

Yeni APK aynı şekilde, eskisinin **üstüne** kurulur; bilgiler kalır. Önce yine de yedek alın.

APK her zaman **aynı bilgisayarda** üretilmeli. Deneme sürümü bu bilgisayardaki `C:\Users\<ad>\.android\debug.keystore` dosyasıyla imzalanır. Bu dosya değişirse Android yeni sürümü eskisinin üstüne kurmaz, "Uygulama yüklenmedi" der. O zaman yedek alıp eski uygulamayı silmek gerekir. Bu yüzden dosyanın bir kopyasını saklayın (depoya koymayın).

## 5. APK üretmek (geliştirici)

Gerekenler: Node.js 24 ya da üstü ve Android Studio.

```powershell
npm run android:apk
```

Sonuç: `cikti/pergel-deneme.apk`. Play Store için: [play-store.md](play-store.md).
