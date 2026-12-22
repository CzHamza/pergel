# Pergel

Özel ders veren ve YKS koçluğu yapan bir lise matematik öğretmeni için hazırlanmış takip uygulaması. Öğrenciler, haftalık ders programı, iptal/telafi, ödemeler ve koçluk (deneme netleri, haftalık görevler, konu takibi) tek yerde.

Adı, matematik öğretmeninin elinin altındaki araçtan geliyor. İlk adı "Ders Defterim" idi; Play Store'daki "Özel Ders Defteri"ne fazla benzediği için değiştirildi. Adı değiştirmek için [src/lib/uygulama.ts](src/lib/uygulama.ts) ve [index.html](index.html) yeterli.

Uygulama telefonda çalışan bir web uygulamasıdır (PWA): bir bağlantıyla açılır, ana ekrana eklenir, internet olmadan da çalışır. Hesap açmak gerekmez; bütün bilgiler yalnızca telefonda durur.

**Canlı adres:** https://czhamza.github.io/pergel/ (Android'de Chrome ile açıp **Ana ekrana ekle**'ye dokunmak yeterli.)

**Android uygulaması:** aynı uygulama, derslerden önce bildirim göndererek. Kurulum ve bilgilerin taşınması: [docs/android-kurulum.md](docs/android-kurulum.md). Play Store'da yayınlama listesi: [docs/play-store.md](docs/play-store.md).

**Annenize verilecek belge:** [docs/kullanim-kilavuzu.md](docs/kullanim-kilavuzu.md) (ekran görüntülü, sade dille).

---

## Ne yapabiliyor?

**Her gün**
- **Bugün** sayfası: bugünkü dersler saat sırasıyla, sıradaki ders sarı "fosforlu kalem" ile işaretli. Büyük **Yapıldı** ve **İptal / ertele** düğmeleri.
- Yalnızca istisnaları işaretlemek yeterli: işaretlenmeyen geçmiş dersler kendiliğinden "yapıldı" sayılır (Ayarlar'dan kapatılabilir).
- Yapılmayan ders için: başka güne alma, öğrenci iptali, öğretmen iptali, telafi takibi, son dakika iptalinde ücret alma seçeneği.
- Her işlemden sonra 10 saniyelik **Geri al**; Ayarlar'da son 20 işlemin geçmişi.

- **Ders hafızası**: geçen dersin konusu ve ödevi sonraki derste kendiliğinden görünür; ödev yapılmış / yarım / yapılmamış diye işaretlenir.
- İşlenen konu hazır listeden seçilir, konu takibi kendiliğinden güncellenir.

**Program**
- Haftalık ders saati bir kere girilir, her hafta tekrar eder. Çakışma uyarısı.
- Ders saati kalıcı değişince geçmiş kayıtlar ve ödemeler bozulmaz.
- Tek seferlik ek ders, telafi dersi, **Boş saatlerim** listesi (WhatsApp ile gönderilebilir).
- **Tatil / izin**: bir tarih aralığındaki bütün dersleri tek seferde "tatil" yapar.
- Telefonun takvimine ekleme (Google Takvim bağlantısı ya da .ics dosyası, dersten 30 dk önce hatırlatma).

**Hatırlatmalar (yalnızca Android uygulaması)**
- Her dersten önce bildirim (15, 30, 45 dakika ya da 1 saat; kapatılabilir). Ders bitince **Ders yapıldı mı?** sorusu; bildirimin üstünde **Yapıldı** ve **İptal / ertele** düğmeleri.
- Ders iptal edilince, ertelenince, saati değişince, tatil eklenince ya da öğrenci ayrılınca hatırlatmalar kendiliğinden güncellenir.
- Bildirimler telefonun içinde kurulur; internet ya da sunucu kullanılmaz. Uygulamanın internet izni yoktur.

**Ödemeler**
- Dört ücret tipi: saatlik, ders başı, aylık sabit (başlangıç gününde her ay), paket (ör. 4 ders peşin). Koçluk için ayrı aylık ücret.
- Kimin ne kadar borcu olduğu, son ödeme tarihi, kalem kalem **hesap dökümü** (yazdırılabilir). Yanlış yazılan ödeme sonradan düzeltilebilir ya da silinebilir.
- **Ücret geçmişi**: ücret değişince yeni ücretin başladığı gün sorulur; eski dersler eski ücretle kalır. Koçluk kapatılınca geçmiş koçluk ücretleri silinmez; ayrılıp dönen öğrenciye aradaki aylar yazılmaz.
- **Ödeme aldım**: borcu olanlar listenin başında; öğrenci seçilince borcun tamamı kendiliğinden yazılır.
- Aylık rapor: alınan ödeme, ders sayısı/saati, son 6 ayın grafiği, öğrenci öğrenci döküm.

**Koçluk (YKS)**
- YKS geri sayımı (2027 TYT: 19 Haziran 2027; Ayarlar'dan değiştirilebilir).
- TYT/AYT deneme girişi: test test doğru/yanlış, net = doğru − yanlış/4. Alan (SAY/EA/SÖZ/DİL) bazında AYT testleri, soru sayıları düzenlenebilir.
- Net grafiği ve hedef net çizgisi, en çok zorlandığı test uyarısı.
- Denemede yanlış yapılan matematik konuları: en çok tekrar edenler listelenir, tek dokunuşla haftalık görev olur.
- Haftalık görevler (ilerlemeli), görüşme notları, konu takibi (9–12. sınıf, TYT ve AYT konu listeleri, 2026-2027 müfredatına göre).

**Veli iletişimi (WhatsApp)**
- Hazır mesajlar: ders sonrası, ödeme hatırlatma, ödeme alındı, ders değişikliği, iptal, hatırlatma, haftalık koçluk raporu, haftalık görevler, aylık hesap özeti, boş saatler.
- **Aylık gelişim raporu** (PDF): işlenen konular, ödevler, denemeler, net grafiği ve öğretmen notu. Ödeme bilgisi yalnızca istenirse eklenir; öğretmenin kendine notları hiç girmez.
- Türkçe ekler doğru çekilir ("Ali'nin", "15:00'te", "19:00'a").
- Uygulama kendi kendine mesaj göndermez; WhatsApp açılır, **Gönder**'e öğretmen basar.

**Güven**
- Veriler yalnızca telefonda (localStorage); tarayıcıdan "kalıcı depolama" izni istenir.
- Her gün otomatik yedek (son 7 gün); yedekten geri yükleme, eski güne dönme ve hepsini silme işlemlerinden önce ayrıca yedek.
- **Yedek al ve gönder**: yedeği WhatsApp/e-posta ile kendine gönderme; yeni telefonda geri yükleme. 7 gün yedek alınmazsa hatırlatma.

---

## Neden böyle tasarlandı? (Farkımız)

Araştırma raporları: [docs/arastirma/](docs/arastirma/). Kısaca:

- **Pazar boş değil ama sahipsiz.** Play Store'da Türk geliştiricilerin benzer uygulamaları var (Tutor Ledger "Özel Ders Defteri", Hoca, TeacherHub, Özel Ders Takip Ajandam), ama indirmeleri çok düşük ve hepsi genç, teknolojiye yatkın öğretmene göre yapılmış. Büyük yabancı platformlar (TutorBird, My Music Staff, Teachworks) işletme ölçeğinde, İngilizce ve pahalı.
- **Rakiplerden aldıklarımız:** haftalık planı bir kere girip tekrarlatma (Tutor Ledger), tek dokunuşla yapıldı/gelmedi ve gelmeyende "ücret al / telafi" seçeneği (Hoca), paket bakiyesi ve kalan ders (Teachworks), ders durumları ve telafi takibi (TutorBird, My Music Staff), WhatsApp'a hazır mesaj (yerli uygulamalar), hesapsız ve internetsiz kullanım (TutorTally).
- **Bizim özgün yanlarımız:**
  1. **51 yaşındaki, teknolojiye uzak bir öğretmen için tasarlandı.** Büyük yazı (3 boy), Atkinson Hyperlegible yazı tipi, her düğmede yazı, kaydırma/uzun basma yok, her işlemde Geri al, silmeden önce onay, adım adım öğrenci ekleme sihirbazı, her sayfada Yardım.
  2. **"Yalnızca istisnaları işaretle" modeli.** Ders yapıldıysa hiçbir şey yapmak gerekmez; günlük yük sıfıra yakın.
  3. **Özel ders + YKS koçluğu aynı öğrencide.** Yabancı uygulamaların hiçbirinde deneme neti takibi yok; yerli koçluk uygulamaları da özel ders ücretini bilmiyor.
  4. **Türkiye gerçekliği:** TL, nakit/havale, bayram ve sömestr tatilleri için toplu iptal, 2026-2027 müfredat geçişine göre ayrılmış konu listeleri, doğru Türkçe ekler.
  5. **Hesapsız, kurulumsuz, internetsiz PWA.** Bir bağlantıyla açılır; veri kimseyle paylaşılmaz.
  6. **"Kareli defter" görünümü:** öğretmenin alıştığı kâğıt defter hissi; mavi tükenmez kalem, kırmızı kalem yalnızca borç/iptal için, sarı fosforlu kalem sıradaki ders için.

Tasarım planı: [docs/tasarim-plani.md](docs/tasarim-plani.md).

---

## Bilgisayarda çalıştırma

Gerekenler: Node.js 20 veya üstü.

```powershell
npm install
```

```powershell
npm run dev
```

Tarayıcıda `http://localhost:5173` açılır. Aynı Wi-Fi'deki telefondan denemek için terminalde yazan `Network:` adresini (ör. `http://192.168.1.20:5173`) telefonda açın.

> Not: "Ana ekrana ekle" ve internetsiz çalışma yalnızca **https** adresinde (yayınlandıktan sonra) tam çalışır.

## Android uygulaması

Uygulama [Capacitor](https://capacitorjs.com) ile paketlenir: `src/` içindeki aynı kod `--mode android` ile derlenip `android/` projesine konur. Yalnızca telefonda olan kısımlar (bildirim, dosya paylaşma, yazdırma) `src/lib/android.ts` içindedir ve internet sitesine hiç girmez.

Gerekenler: Node.js 24 ya da üstü ve Android Studio. Deneme APK'sı (`cikti/pergel-deneme.apk`):

```powershell
npm run android:apk
```

Android bölümlerinin görünüşünü tarayıcıda denemek için (bildirim gelmez):

```powershell
npx vite --mode android --port 5174
```

## Yayın

Uygulama GitHub Pages'te yayında: https://czhamza.github.io/pergel/

[.github/workflows/yayinla.yml](.github/workflows/yayinla.yml) ana dala (`master`) her gönderimde testleri çalıştırır, derler ve yayınlar. Elle tetiklemek için GitHub'da **Actions → Yayınla → Run workflow**.

Not: Pages ortamı (`github-pages`) yalnızca izin verilen dallardan yayın kabul eder; `master` bu listeye eklendi. Dal adı değişirse **Settings → Environments → github-pages** altından yeni dal eklenmeli.

Adres herkese açık olsa bile kimse annenizin bilgilerini göremez: bilgiler sunucuda değil, yalnızca onun telefonunda durur.

**Güncelleme:** Yeni sürüm yayınlandığında uygulamanın üstünde "Uygulamanın yeni sürümü hazır. Şimdi güncelle" bandı çıkar.

---

## Testler

```powershell
npm test
```

124 birim testi:
- Hatırlatmalar (`src/domain/hatirlatma.test.ts`, `src/lib/hatirlatici.test.ts`): hangi ders için ne zaman bildirim kurulacağı; iptal, erteleme, tatil, ayrılan öğrenci ve saat değişikliği; izin kapalıyken davranış; yalnızca değişenlerin yeniden kurulması.
- Tarih, para, telefon, Türkçe ekler, mesajlar, program/çakışma/boş saat, ücret tipleri (saatlik, ders başı, aylık, paket, koçluk, erteleme), aylık rapor, net hesabı, örnek veri.
- Ücretin zamana yayılan kuralları için 16 geri dönüş testi (`src/domain/donemler.test.ts`): ders saati bugünden değişince o günün dersi kaybolmuyor, ertelenen ders yeni düzenli dersle çakışınca iki kez sayılmıyor, zam eski dersleri etkilemiyor, koçluk kapatılınca geçmiş ücretler kalıyor, sonradan açılan koçluk geriye dönük işlemiyor, ayrılıp dönen öğrenciye aradaki aylar yazılmıyor, paket tarihi kaymıyor.
- Kod incelemesinde bulunan hatalar için geri dönüş testleri (`src/domain/kurallar.test.ts`, `src/store/depo.test.ts`): tutar okuma, mesajların gün adı, takvim dosyası, boş saatler, telafi listesi, başlangıç günü düzeltme, geri dönen öğrenci, geri alma, bozuk veri.

```powershell
npm run e2e
```

30 uçtan uca test (telefon boyutunda, bilgisayardaki Edge ile; Chrome için `$env:KANAL='chrome'; npm run e2e`):
- İlk açılış → ilk öğrenci sihirbazı → öğrenci sayfası → sayfa yenilenince bilgiler duruyor
- Telefonun geri tuşu açık pencereyi kapatıyor, yarım kalan formu silmiyor ve pencereler kapandıktan sonra boşa gitmiyor
- Ödeme düzeltme/silme, bütün bilgileri silmekten vazgeçme, AYT denemesi kaydetme
- Ders yapıldı / geri al, ders iptali (iki adımlı soru) → telafi listesi, ödeme alma → borç listesi
- 24 sayfa ve açık pencere için **axe WCAG 2.1 AA denetimi: 0 hata**
- "Çok büyük" yazı boyutunda hiçbir sayfa yana taşmıyor
- Android'e özgü bölümler (`e2e/android.spec.ts`): ilk açılışta yedek yükleme, hatırlatma kartı ve ayarları; internet sitesinde bu bölümlerin görünmemesi

Bildirimin telefona gelmesi, yeniden başlatma, paylaşma ve geri tuşu tarayıcıda denenemez; Android 16 emülatöründe elle denendi.

Kılavuz ekran görüntülerini yeniden üretmek için:

```powershell
$env:EKRAN='1'; npx playwright test e2e/ekran-goruntuleri.spec.ts
```

Uygulama simgelerini yeniden üretmek için: `node scripts/simgeler.mjs`

---

## Proje yapısı

```
src/
  domain/      İş kuralları (saf fonksiyonlar, test edilir)
    types.ts       Veri modeli
    program.ts     Haftalık program → ders olayları, çakışma, boş saatler, telafi
    hesap.ts       Ücret tipleri, borç/ödeme, hesap dökümü, aylık rapor
    kocluk.ts      Net hesabı, TYT/AYT testleri, haftalık görevler
    donemler.ts    Ücret geçmişi, koçluk dönemleri, ara verme, ders saati ve başlangıç günü değişikliği
    dersNotu.ts    Ders hafızası: konu, ödev, geçen ders
    gelisim.ts     Aylık gelişim raporu, tekrar eden yanlış konular
    hatirlatma.ts  Hangi ders için ne zaman bildirim gelecek
    odeme.ts       Ödeme yöntemleri, tutar denetimi
    ogrenci.ts     Sınıf yazısı, mesajın gideceği numara
    mesajlar.ts    WhatsApp mesaj şablonları
    konular.ts     Konu listeleri (data/konular.json)
  store/       Depolama (zustand + localStorage), geri al, otomatik yedek, sürüm göçü, örnek veri
  lib/         Tarih, para, telefon, Türkçe ekler, yönlendirme, paylaşma, takvim, kurulum, Android köprüsü
  components/  Ortak parçalar (pencere, onay, form alanları, grafikler, yardım)
  screens/     Sayfalar
e2e/           Uçtan uca testler ve ekran görüntüsü üretici
android/       Android projesi (Capacitor); src/ değişince npm run android:apk ile güncellenir
docs/          Kullanım kılavuzu, Android kurulumu, Play Store listesi, tasarım planı, araştırma raporları, ekran görüntüleri
scripts/       Simge ve APK üretici
```

Teknik: React 19, TypeScript, Vite, vite-plugin-pwa (Workbox), Capacitor, zustand, lucide-react, Vitest, Playwright + axe-core.

## Nasıl yapıldı?

- **Araştırma (3 paralel ajan):** uluslararası uygulamalar ve yerli rakipler; Türkiye özel ders/YKS koçluğu pratiği ve 2026-2027 müfredatı; yaşlı dostu arayüz ve PWA teknik kararları.
- **Beceriler:** `frontend-design` (tasarım yönü ve "kareli defter" konsepti), `dataviz` (grafik renkleri doğrulama betiğiyle denetlendi).
- **Doğrulama:** uygulama içi tarayıcıda telefon boyutunda ekran ekran gezildi; axe erişilebilirlik denetimi; bağımsız bir ajanla "51 yaşında öğretmen" gözüyle kullanılabilirlik değerlendirmesi ve ayrı bir ajanla ücret hesabı doğruluk incelemesi.
- **İncelemelerden çıkanlar:** kullanılabilirlik değerlendirmesi 12 sorun buldu. Bunlar düzeltildi: hesap dökümündeki +/− işaretleri kaldırıldı; "ödenmemiş / bekleyen ödeme / kalan" yerine her yerde "borç" deniyor; "Ders yapılmadı" iki adımlı oldu; seçili seçenekler iş düğmelerinden ayrıldı; haftalık "hedefler" "görevler" oldu; yazısız düğmelere yazı eklendi; yedek uyarısı belirginleşti; grafik yazıları büyüdü. Ücret incelemesi 7 hata doğruladı; hepsi düzeltildi ve her biri için test yazıldı.

## Bilinen sınırlar

- Veriler tek telefonda; iki cihaz arasında eşitleme yok (yedek dosyasıyla taşınabilir).
- iPhone'da Safari, 7 gün boyunca açılmayan sitelerin verisini silebilir. Ana ekrana eklenmiş uygulamada bu kural uygulanmaz; bu yüzden iPhone'da ana ekrana eklemek şart. Yine de düzenli yedek önerilir.
- İnternet sitesi (PWA) bildirim göndermez; orada hatırlatma için telefon takvimine ekleme kullanılır. Bildirim yalnızca Android uygulamasındadır.
- Android uygulaması ile internet sitesi birbirinin bilgilerini görmez; yedek dosyasıyla taşınır.
- Bazı telefonların pil tasarrufu bildirimleri geciktirebilir ya da engelleyebilir; uygulama fark edince uyarır, Ayarlar'da ne yapılacağı yazar.
