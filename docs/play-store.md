# Play Store'da yayınlama listesi

Kurallar 22 Aralık 2026'da Google'ın kendi sayfalarından okundu. Yayından hemen önce bağlantılardan yeniden bakın.

Hesap açma, ödeme, kimlik doğrulama ve yükleme işlerini hesap sahibi kendisi yapar.

## Önce karar: gerçekten Play Store gerekli mi?

| Yol | Ne gerekir? | Kime uygun? |
|---|---|---|
| Deneme APK'sı ([android-kurulum.md](android-kurulum.md)) | Hiçbir şey | Tek telefon. **Şu an için bu yeterli.** |
| Play Store, iç test | Geliştirici hesabı | En çok 100 kişi. 12 kişi şartı yok, güncellemeler Play Store'dan gelir. |
| Play Store, herkese açık | Geliştirici hesabı ve 14 günlük kapalı test | Başka öğretmenler de kullanacaksa. |

Play sürümü, deneme sürümünden **ayrı bir uygulamadır**. Ona geçerken bilgiler yine yedekle taşınır.

## 1. Hesap

- [ ] Kişisel hesap açın. Bir kereye mahsus **25 ABD doları**; 18 yaş şartı var.
- [ ] Kimlik doğrulaması ve Play Console telefon uygulamasıyla Android telefon doğrulaması istenir.
- [ ] Kişisel hesapta Play Store sayfasında **yasal adınız, ülkeniz ve geliştirici e-postanız herkese görünür**. Uygulamadan para kazanırsanız açık adresiniz de görünür. Bu iş için ayrı bir e-posta açmak iyi olur. ([kaynak](https://support.google.com/googleplay/android-developer/answer/13628312))
- [ ] Kuruluş hesabı D-U-N-S numarası ister; bu uygulama için gerekmez.

## 2. Zorunlu test (herkese açık yayın için)

13 Kasım 2023'ten sonra açılan kişisel hesaplarda, yayından önce **en az 12 kişinin kesintisiz 14 gün** kapalı teste katılmış olması gerekir. Sonra üretim erişimi için başvurulur; inceleme çoğunlukla 7 gün ya da daha az sürer. ([kaynak](https://support.google.com/googleplay/android-developer/answer/14151465))

- [ ] Android telefonu ve Google hesabı olan 12 kişi bulun. Birkaç kişi fazlası iyi olur, çünkü ayrılan olursa sayı düşer.

İç test bu şartın dışındadır ve en çok 100 kişiliktir. ([kaynak](https://support.google.com/googleplay/android-developer/answer/9845334))

## 3. İmza anahtarı

Google'ın "Play uygulama imzalama" hizmeti kendiliğinden açıktır. Sizde yalnızca **yükleme anahtarı** durur; kaybolursa Google'dan sıfırlanması istenebilir.

Anahtarı bir kere oluşturun (şifre sorar, sonra ad ve ülke bilgisi):

```powershell
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -keystore "$HOME\pergel-yukleme.jks" -alias pergel -keyalg RSA -keysize 2048 -validity 10000
```

Sonra `android/keystore.properties` dosyasını oluşturun:

```
dosya=C:/Users/<ad>/pergel-yukleme.jks
ad=pergel
sifre=<seçtiğiniz şifre>
```

- [ ] `.jks` dosyasını ve şifreyi güvenli bir yerde yedekleyin. **Depo herkese açık:** ikisi de `.gitignore`'dadır, elle de eklemeyin.

## 4. Yüklenecek dosya

- [ ] Her yüklemede `android/app/build.gradle` içindeki `versionCode` bir artmalı.
- [ ] Dosyayı üretin:

```powershell
npm run android:play
```

Sonuç `cikti/pergel.aab` olur. Uygulama Android 17'yi (API 37) hedefliyor; Google'ın istediği en az API 36.

## 5. Mağaza sayfası

| Ne? | Kural | Durum |
|---|---|---|
| Uygulama adı | En çok 30 karakter | Pergel |
| Kısa açıklama | En çok 80 karakter | Taslak aşağıda |
| Uygulama simgesi | 512×512 PNG, en çok 1 MB | Hazır: `public/icon-512.png` |
| Öne çıkan görsel | 1024×500, saydam olmayan | **Yok, hazırlanacak** |
| Telefon ekran görüntüsü | 2–8 tane; kenarlar 320–3840 piksel, uzun kenar kısanın en çok 2,3 katı | `docs/ekran/` içindekiler uygun. Örnek verilerle çekilmiştir; gerçek öğrenci bilgisi koymayın. |

Kısa açıklama taslağı: *Özel ders programı, ödeme ve YKS koçluk takibi. Hesap yok, internet gerekmez.*

## 6. Formlar

- [ ] **Gizlilik politikası:** veri toplanmasa da herkese açık bir internet adresi gerekir. Taslak aşağıda.
- [ ] **Veri güvenliği:** "Veri toplanmıyor, paylaşılmıyor." Uygulamanın internet izni yoktur. Yedeği ve mesajları kullanıcı kendisi, kendi seçtiği uygulamayla gönderir.
- [ ] İçerik derecelendirme anketi.
- [ ] Hedef kitle: 18 yaş ve üstü (öğretmenler).
- [ ] Reklam yok, uygulama içi satın alma yok.

Tam zamanlı alarm için `SCHEDULE_EXACT_ALARM` kullanıldı. Bunu kullanıcı telefondan açar. Google, `USE_EXACT_ALARM` iznini yalnızca alarm ve takvim uygulamalarına verdiği için o seçilmedi.

### Gizlilik politikası taslağı

> **Pergel gizlilik politikası**
>
> Pergel'e yazdığınız öğrenci, ders, ödeme ve koçluk bilgileri yalnızca sizin telefonunuzda saklanır. Uygulamanın internet izni yoktur; geliştirici bu bilgileri göremez, toplamaz ve kimseyle paylaşmaz. Reklam ya da izleme aracı yoktur.
>
> Yedek dosyası, rapor ya da WhatsApp mesajı gönderdiğinizde bunu kendi seçtiğiniz uygulamayla siz gönderirsiniz; o uygulamanın kendi gizlilik kuralları geçerlidir.
>
> Bilgileri silmek için **Ayarlar → Bütün bilgileri sil**'i kullanabilir ya da uygulamayı kaldırabilirsiniz.
>
> İletişim: *(geliştirici e-postası)*. Yürürlük tarihi: *(tarih)*

## 7. Ayrıca izlenecek: geliştirici doğrulaması

Google, Play Store dışından kurulan uygulamalar için de geliştirici doğrulaması getiriyor. 30 Eylül 2026'da Brezilya, Endonezya, Singapur ve Tayland'da başladı, 2027'de yayılması planlanıyor. Türkiye için tarih açıklanmadı. Başlarsa deneme APK'sı için ücretsiz "sınırlı dağıtım" hesabı (en çok 50 cihaz) yeterli olabilir.
