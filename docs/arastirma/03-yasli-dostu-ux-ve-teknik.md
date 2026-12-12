# 03 — Yaşlı Dostu UX ve Teknik Kararlar (Araştırma Raporu)

> **Kapsam:** Mobil öncelikli, Türkçe arayüzlü, sunucusuz (veriler cihazda) bir PWA (React + Vite).
> **Hedef kullanıcı:** 51 yaşında, teknolojiye güveni düşük bir matematik öğretmeni. Ağırlıklı olarak Android telefon; iPhone veya tablet ihtimali de var.
> **Tarih:** Aralık 2026. Köşeli parantezli numaralar ([n]) en alttaki **Kaynaklar** listesine karşılık gelir.
> **Not:** "Test edilmeli" diye işaretlenen maddelerde birincil kaynaklar kesin bir davranış belgelemiyor. Bunları ilk kurulumda onun telefonunda birlikte denemek gerekir.

---

## 0. Bir bakışta özet

| Konu | Karar |
|---|---|
| Gövde yazısı | 18 px (1.125rem), satır yüksekliği 1.5; hiçbir metin 16 px'in altına inmez |
| Dokunma alanı | Her şey en az 48×48 px; ana düğmeler ve liste satırları en az 64 px yüksek; aralar en az 8 px (ana düğmeler arasında 16 px) |
| Kontrast | Metinde hedef 7:1, alt sınır 4.5:1; simge ve kenarlıklarda en az 3:1 |
| Gezinme | Altta 3–4 sekme (en fazla 5), simge + yazı birlikte, hep görünür; hamburger menü yok |
| Gizli etkileşim | Kaydırarak silme, uzun basma, sürükleme yok; her işlem görünür bir düğmeyle yapılır |
| Silme | Özel bir onay penceresi ("Öğrenciyi sil" / "Vazgeç") ve geri getirilebilen "Silinenler" kutusu |
| Kayıt geri bildirimi | Açık bir "Kaydet" düğmesi ve kalıcı yeşil "Kaydedildi" şeridi (role="status"); 2 sn'lik toast yok |
| Depolama | IndexedDB; ilk kayıtta `navigator.storage.persist()`; Safari'nin 7 gün kuralına karşı ana ekrana ekleme şart |
| Yedek | `.txt` uzantılı JSON dosyası; Web Share ile WhatsApp/Drive/e-posta, yoksa indirme; haftalık hatırlatma |
| Hatırlatma | Android: derse göre Google Takvim "Takvime ekle" bağlantısı (`recur=RRULE`). iPhone/Samsung: `.ics` (test edilmeli) |
| WhatsApp | `https://wa.me/905XXXXXXXXX?text=<encodeURIComponent>`; numara normalleştirme fonksiyonu |
| Sesle yazma | v1'de özel mikrofon düğmesi yok; klavyenin mikrofonu (Gboard / iOS Dikte) önerilir |
| Rapor | Önce WhatsApp metni olarak paylaşma; ikincil yol `window.print()` ve "PDF olarak kaydet" |

---

## 1. Yaşlı ve dijital okuryazarlığı düşük kullanıcılar için UX

### 1.1 Araştırma bulguları (neden önemli?)

- **NN/g (2013), 65 yaş üstü ile 21–55 yaş karşılaştırması [3]:** Görev başarısı %55,3'e karşı %74,5; görev süresi 7:49'a karşı 5:28; görev başına hata 2,4'e karşı 1,1. Yaşlı kullanıcılar bir görevden **neredeyse iki kat daha sık vazgeçiyor** ve sorunlarda **%90 oranında kendilerini suçluyor** (gençlerde %58). Web kullanma becerisi 25–60 yaş arasında **yılda yaklaşık %0,8** düşüyor [3][4].
- Kullanıcımız 51 yaşında, yani 65 yaş grubunda değil. Yine de NN/g, yakını görme güçlüğünün (presbiyopi) 40'lı yaşlarda başladığını ve bu yaştaki kişilerin 20'li yaştaki tasarımcılardan daha büyük yazıya ihtiyaç duyduğunu vurguluyor [4]. "Teknolojiye güveni düşük" olması kaygı, kendini suçlama ve vazgeçme etkilerini artırır. Bu yüzden yaşlı kullanıcı kuralları onun için de geçerli.
- **NN/g 2019 [4]:** Mobilde küçük ve soluk renkli metin, küçük düğmeler, tek biçim kabul eden alanlar (ör. tarih/saat seçicide zorlanıp saati yazmak ya da söylemek isteyen katılımcı), tireli veya parantezli telefon numarasını reddeden formlar ve gözden kaçan hata mesajları en sık görülen sorunlar. Ayrıntılı 87 kural NN/g'nin ücretli 65+ raporunda yer alıyor [5].
- **W3C WAI "Developing Websites for Older People" [1][2]:** Önerilerin çoğu WCAG'a dayanıyor: büyük varsayılan yazı ve %200'e kadar büyütme (1.4.4), 4.5:1 kontrast (hedef 7:1, 1.4.6), bilginin yalnızca renkle verilmemesi (1.4.1), tutarlı gezinme ve tutarlı adlandırma (3.2.3 / 3.2.4), beklenmedik bağlam değişikliği olmaması (3.2.1 / 3.2.2), etiketler ve talimatlar (3.3.2), hatanın tanımlanması ve düzeltme önerisi (3.3.1 / 3.3.3), süre sınırı olmaması (2.2.1), sade dil (3.1.5), göndermeden önce gözden geçirme imkânı (3.3.4 / 3.3.6) ve yeni pencere ya da açılır pencere açmama.

### 1.2 Yazı boyutu ve satır aralığı

- **Alt sınır:** ABD Sağlık Bakanlığı (health.gov) web rehberi gövde metni için **en az 16 px (12 pt)**, yaşlı ya da görme sorunu olan okurlar için **19 px (14 pt)** öneriyor. Satır yüksekliği yazı boyutunun **%130–150'si** olmalı [28]. NN/g de yaşlılara yönelik sitelerde varsayılan yazının **en az 12 pt** olmasını ve kullanıcının yazıyı büyütebilmesini öneriyor [3].
- **Apple HIG:** iOS'ta varsayılan gövde yazısı **17 pt**, en küçük yazı **11 pt**. Yazı en az **%200** büyütülebilmeli. İnce yazı ağırlıklarında önerilenden daha büyük boyut kullanılmalı [10].
- **WCAG 1.4.8 (AAA) [23]:** Satır aralığı **en az 1,5**, paragraf aralığı satır aralığının **en az 1,5 katı**, satır uzunluğu **en fazla 80 karakter**, iki yana yaslı metin yok.
- **Akademik derleme (Hou ve ark. 2022, mobil cihazda yaşlılar) [29]:** Önerilen boyutlar çalışmadan çalışmaya değişiyor; tablette 14–22 pt'ye kadar çıkıyor. Yaşlılar büyük yazıyı tercih ediyor ama "daha büyük her zaman daha iyi değil": çok büyük yazı okuma hızını düşürüyor. Bu yüzden sabit bir dev boyut yerine **iyi bir varsayılan ve sistem ayarına uyum** en doğru yol.
- **Sistemin yazı boyutu ayarına uymak:**
  - Chrome (Android), 2026'da `<meta name="text-scale" content="scale">` etiketiyle işletim sisteminin yazı boyutu ayarını sayfaya yansıtabiliyor. Bunun için kökte (`html`) px cinsinden font-size **tanımlanmamalı**, ölçüler `rem`/`em` ile verilmeli ve `line-height` birimsiz yazılmalı. Bu etiketle birlikte `env(preferred-text-scale)` kullanılırsa ölçekleme iki kez uygulanır [30][31]. Hangi sürümle geldiği kaynaklarda farklı: web-features 146 diyor, caniuse 150 diyor [31]. Safari ve Firefox bu etiketi desteklemiyor.
  - iOS Safari'de Dynamic Type için `font: -apple-system-body` ve `@supports` deseni kullanılıyor. Firefox Android sistem yazı boyutunu zaten varsayılan olarak uyguluyor [32].
  - Yakınlaştırma **asla kapatılmamalı**: `user-scalable=no` ve `maximum-scale=1` yasak [27].
- **Pratik not:** iOS Safari, yazısı 16 px'in altında olan bir form alanına dokununca sayfayı kendiliğinden yakınlaştırır. Bu da kafa karıştırır. Form alanlarının yazısı en az 16 px olmalı; bizim kararımız zaten 18 px.

### 1.3 Dokunma alanı ve aralıklar

| Kaynak | En küçük boyut | Aralık |
|---|---|---|
| WCAG 2.2 SC 2.5.8 (AA) [7] | 24×24 CSS px (ya da merkezler arası 24 px boşluk) | — |
| WCAG 2.2 SC 2.5.5 (AAA) [8] | 44×44 CSS px; sık kullanılan, geri alınması zor ya da kenara yakın hedeflerde daha büyüğü | — |
| Apple HIG [10] | 44×44 pt (alt sınır 28×28 pt) | Çerçeveli öğelerde yaklaşık 12 pt, çerçevesizlerde yaklaşık 24 pt boşluk |
| Material / Android [12] | 48×48 dp (yaklaşık 9 mm) | En az 8 dp |
| NN/g [6] | **En az 1 cm × 1 cm** fiziksel boyut; ana eylemlerde yaklaşık 2 cm | Çok küçük hedeflerde boşluk eklemek sorunu çözmez; ekrandaki öğe sayısını azaltın |
| Jin ve ark. 2007, yaşlı kullanıcılar (W3C özetinden) [9] | 11,43 mm | 3,17–12,7 mm |

Telefonlarda 1 CSS px yaklaşık 1 dp'dir, yani 48 px ≈ 7,5–9 mm ve **64 px ≈ 1 cm**. NN/g'nin 1 cm kuralı ile yaşlılar üzerindeki 11,4 mm bulgusu birlikte düşünüldüğünde ana düğmeler için **64 px** makul bir hedef.

### 1.4 Kontrast ve renk

- Metinde 4.5:1 zorunlu (AA), 7:1 hedef (AAA). Simgeler, form kenarlıkları ve odak göstergesi için 3:1 [1].
- Hata, başarı ve "ödenmedi" gibi durumlar **yalnızca renkle** anlatılmaz. Her zaman yazı ve simge de olur (WCAG 1.4.1) [1][19].
- W3C, aşırı parlaklığı azaltmak için saf beyaz yerine yumuşak, hafif tonlu açık bir zemin kullanılabileceğini belirtiyor [1].
- Açık gri yer tutucu (placeholder) metni etiket yerine kullanılmaz; NN/g'nin bulduğu "soluk metin" sorunu tam olarak budur [4].

### 1.5 Simge ve etiket

- NN/g: Her simgenin yanında, kullanıcı hiçbir şey yapmadan görünen **bir yazı etiketi olmalı**. Evrensel olarak tanınan simge çok az: ev, yazıcı, büyüteç. Kalp ve yıldızın anlamı siteden siteye değişiyor. Hover ile açılan ipuçları dokunmatik ekranda çalışmaz [16].
- Apple HIG: Sekme etiketleri olmalı ve mümkünse tek kelime olmalı [11].

### 1.6 Gezinme

- **Alt sekme çubuğu:** Material 3, gezinme çubuğunu **3–5 eşit önemde hedef** için öneriyor [13]. NN/g'ye göre 5'ten fazla öğede rahat dokunma alanı sığmıyor ve 4–5 ana seçenek her zaman görünür kalabiliyor [14]. Apple, sekme çubuğunun gizlenmemesini, sekmelerin kapatılıp gizlenmemesini ve "Daha Fazla" (taşma) sekmesinden kaçınılmasını söylüyor. İçeriği boş bir bölüm gizlenmez; neden boş olduğu açıklanır [11].
- **Gizli gezinme zararlı:** NN/g ölçümlerine göre hamburger menü içeriğin bulunabilirliğini **%20'den fazla** düşürüyor, mobilde görevleri **%15 yavaşlatıyor** ve algılanan zorluğu artırıyor [15]. NN/g'nin yaşlı kullanıcı rehberi de açılır, hover'la açılan ve hareket eden menülerden kaçınılmasını istiyor [3].
- Hiyerarşi sığ olmalı. Her alt ekranın sol üstünde **yazılı "Geri" düğmesi** bulunmalı; Android'in geri hareketi bilinmeyebilir. Ekranın adı her zaman büyük başlıkla görünmeli; bu, W3C'nin "kullanıcıya nerede olduğunu gösterin" önerisidir [1].

### 1.7 Kaydırma (swipe), uzun basma ve gizli menüler

- NN/g: Kaydırma hareketinin görsel bir ipucu yok, "çoğu kullanıcı bu eylemleri keşfetmeyecek". Kaydırmaya bağlanan eylemlerin görünür alternatifi olmalı [17].
- WCAG 2.5.1 (çok parmaklı veya yol çizen hareketler) ve 2.5.7 (sürükleme) tek dokunuşla yapılabilen bir alternatif istiyor [25][26].
- Uzun basma, çift dokunma ve kaydırarak silme hiçbir işlemin tek yolu olamaz. Atlıkarınca (carousel) da kullanılmaz; NN/g'nin deyişiyle "gözden ırak olan gönülden de ırak olur" [14].

### 1.8 Onay mı, geri alma mı?

- NN/g [18]: Onay penceresi yalnızca **ciddi ve geri dönüşü olmayan** işlemlerde kullanılmalı. Fazla kullanılırsa insanlar okumadan "Evet"e basmayı öğrenir. "Emin misiniz?" gibi genel bir soru koruma sağlamaz. Düğmeler sonucu adlandırmalı ("Dosyayı sil" / "Dosyayı koru") ve hiçbir seçenek varsayılan olarak seçili gelmemeli. Mümkünse onay yerine ya da onayla birlikte **geri alma** sunulmalı; geri alma kaygıyı azaltır.
- Yaşlı kullanıcılar hatalarda kendini suçladığı için [3] geri alma özellikle değerli. Ancak kısa süre sonra kaybolan bir "Geri al" toast'ı yetişilemeyebilir; WCAG 2.2.1 de süre sınırlarından kaçınılmasını istiyor [1].

### 1.9 Hata mesajları

NN/g'nin hata mesajı rehberi [19] ve yaşlı kullanıcı bulguları [3][4]:

- Mesaj hatanın **hemen yanında** görünür, kalın ve kontrastlı yazılır, simgeyle desteklenir; yalnızca renk ya da animasyon kullanılmaz.
- **Sade dil** kullanılır. Sorunu **tam olarak** söyler ve **nasıl düzeltileceğini** anlatır. Kullanıcıyı suçlamaz; "geçersiz" ya da "hatalı" gibi kelimeler ve espri yoktur.
- Kullanıcının girdiği bilgi **silinmez**. Hata, kullanıcı alanı doldurmayı bitirmeden gösterilmez.
- Esnek giriş kabul edilir: telefon numarasındaki boşluk, tire ve parantez sorun değildir; uygulama bunları kendisi temizler [3][4].

| Kötü | İyi |
|---|---|
| "Geçersiz telefon numarası." | "Telefon numarası 10 rakamdan oluşmalı. Örnek: 0532 123 45 67" |
| "Hata oluştu." | "Ders kaydedilemedi çünkü saat seçilmedi. Lütfen bir saat seçin." |
| "Alan zorunludur." | "Öğrencinin adını yazın." |

### 1.10 İlk açılış (onboarding) ve boş ekranlar

- NN/g [20]: Mümkün olduğunca ayrı bir onboarding akışı **yapılmamalı**; o emek arayüzü daha kullanışlı hale getirmeye harcanmalı. Kart kart ilerleyen tanıtımlar görev başarısını artırmıyor ve basit bir uygulamayı karmaşık gösteriyor. Bağlam içinde, ihtiyaç anında verilen ipuçları daha etkili.
- NN/g boş ekran rehberi [21]: (1) Sistemin durumunu söyleyin; ekran hiçbir zaman bomboş kalmasın. (2) O alanın ne işe yaradığını öğretin. (3) Alanı dolduracak işleme giden doğrudan bir düğme koyun.

### 1.11 Tutarlılık

- Aynı işlev her yerde aynı adla ve aynı görünümle sunulur (WCAG 3.2.4). Gezinme her ekranda aynı sıradadır (WCAG 3.2.3) [1].
- NN/g, yaşlı kullanıcılar için gezinmede köklü değişikliklerden kaçınılmasını ve temel görev adımlarının olabildiğince uzun süre aynı kalmasını öneriyor [3].

### 1.12 Tarih ve saat gösterimi

- `Intl.DateTimeFormat('tr-TR', …)` kullanılır [34]. Örnekler: `{ weekday: 'long', day: 'numeric', month: 'long' }` "15 Aralık Salı" verir. Saat `{ hour: '2-digit', minute: '2-digit' }` ile **24 saat** biçiminde "17:30" olarak yazılır.
- Gün adları **kısaltılmadan** yazılır (Pzt değil Pazartesi). "Bugün" ve "Yarın" ifadeleri yazıyla gösterilir. Tarih ve saat ISO biçiminde ya da "3 gün önce" gibi tek başına göreli ifadelerle verilmez.
- Hafta pazartesiyle başlar. Tablo ve çıktılarda kısa biçim `15.12.2026` kullanılabilir.
- NN/g'nin gözlemine göre tarih ve saat seçicileri yaşlıları zorluyor [4]. Bu yüzden ders günü 7 büyük gün düğmesiyle, saat ise büyük bir liste (yarım saat aralıklı) ya da yazılabilen bir alanla seçilir.

### 1.13 Sayı girişi

- `<input type="number">` **kullanılmaz**. GOV.UK'nin gerekçeleri: Chrome (Android dahil) harfleri sessizce siliyor, ekran okuyucular alanı yanlış duyuruyor, kaydırma değeri değiştirebiliyor ve büyük sayılarda yuvarlama yapılıyor. Önerilen kalıp `type="text" inputmode="numeric" pattern="[0-9]*"` [33].
- Ücretler tam TL olarak tutulur ve "1.250 TL" biçiminde gösterilir: `Intl.NumberFormat('tr-TR')` ile biçimlendirilip sonuna " TL" eklenir. Girişte "1250", "1.250" ve "1250 TL" kabul edilir.
- Ders süresi gibi küçük sayılar için büyük **− / +** düğmeleri kullanılır.

### 1.14 Kaygıyı azaltmak: "Kaydedildi mi?"

- NN/g yanıt süresi sınırları [22]: **0,1 sn** altında anlık hissedilir. **1 sn**'ye kadar akış bozulmaz; 1 sn'yi aşan işlemlerde "çalışıyor" göstergesi gerekir. **10 sn**'yi aşan işlemlerde yüzde göstergesi ve iptal imkânı gerekir. Yerel veriyle her kayıt 0,1 sn civarında biter; asıl mesele bunun **kullanıcıya görünür** olması.
- WCAG 4.1.3 (Durum mesajları) [24]: "Kaydedildi" mesajı `role="status"` ile işaretlenmeli ki ekran okuyucu da duyursun. `role="alert"` yalnızca önemli hatalarda kullanılır.
- Yaşlı kullanıcılar, uzun süren görevlerde adımları unutmaya daha yatkın [3]. Bu yüzden form kısa tutulur ve kaydetmeden çıkılırsa uyarı verilir.

**Kararımız (UX):**

1. **Tipografi:** Kökte font-size **tanımlanmaz**. Gövde `1.125rem` (18 px), ikincil metin en az `1rem` (16 px), ekran başlığı `1.5–1.75rem`. `line-height: 1.5` (birimsiz), paragraf arası en az `0.75em`. Sistem yazı tipi kullanılır (`system-ui`: Android'de Roboto, iOS'ta SF; ikisi de Türkçe karakterleri destekler). Ağırlık 400 ve 600; ince yazı yok. Metin iki yana yaslanmaz. `<meta name="text-scale" content="scale">` ve iOS için `-apple-system-body` deseni eklenir. Arayüz %200 yazı büyütmede bozulmadan test edilir. Yakınlaştırma kapatılmaz.
2. **Dokunma alanı:** Her tıklanabilir öğe en az **48×48 px**. Ana düğmeler ve liste satırları en az **64 px** yüksek ve ana düğmeler tam genişlikte. Komşu hedefler arasında en az **8 px**, iki ana düğme arasında **16 px** boşluk. Silme düğmesi diğer düğmelerden en az **24 px** uzakta ve ayrı bir bölgede durur. Liste satırının tamamı tıklanabilir.
3. **Kontrast:** Gövde metninde hedef **7:1** (örneğin hafif tonlu açık zemin üzerinde #1A1A1A), hiçbir metin **4.5:1**'in altına inmez. Simge ve kenarlıklarda en az **3:1**. Odak halkası belirgin. Durumlar renk + yazı + simge ile gösterilir.
4. **Simge ve etiket:** Her simgenin altında ya da yanında yazı vardır; yalnızca simgeden oluşan düğme yoktur. Düğmeler fiille adlandırılır: "Öğrenci ekle", "Dersi kaydet", "Yedek al".
5. **Gezinme:** Altta sabit **3–4 sekme** (en fazla 5), simge + yazı, seçili sekme renk + kalın yazı + gösterge çizgisiyle belli olur. Sekme çubuğu hiçbir ekranda gizlenmez (tam ekran pencereler hariç). Hamburger ve "Diğer" menüsü yok. En fazla **2 seviye** derinlik. Alt ekranlarda yazılı "← Geri" düğmesi. Her ekranda **bir** ana eylem.
6. **Gizli etkileşim yok:** Kaydırarak silme, uzun basma, sürükleme, çift dokunma, atlıkarınca ve hover ipucu kullanılmaz. Her işlem görünür bir düğmeyle yapılır.
7. **Onay ve geri alma:** Öğrenci silme, tüm verileri silme ve yedekten geri yükleme gibi **geri dönüşü zor** işlemler özel metinli bir onay penceresi açar: "Ayşe Yılmaz ve 24 dersi silinsin mi?" Düğmeler "Öğrenciyi sil" ve "Vazgeç"; varsayılan odak "Vazgeç"te. Silinenler 30 gün boyunca **"Silinenler"** bölümünden geri getirilebilir. Rutin işlemlerde (ders yapıldı, ödeme alındı) onay sorulmaz; bunun yerine **kalıcı** bir "Geri al" düğmesi gösterilir. Bu düğme süreyle kaybolmaz; kullanıcı başka bir işlem yapana kadar ekranda kalır.
8. **Hata mesajları:** Alanın hemen altında, kırmızı + simge + kalın yazıyla gösterilir. Ne olduğunu ve nasıl düzeltileceğini **örnekle** söyler. "Geçersiz" ya da "hatalı" kelimesi kullanılmaz. Girilen bilgi silinmez. Doğrulama gönderirken ya da alandan çıkarken yapılır; kullanıcı yazarken yapılmaz.
9. **İlk açılış:** Kart kart tanıtım yok. Tek bir karşılama ekranı ("Hoş geldiniz. Bilgileriniz yalnızca bu telefonda saklanır.") ve **tek düğme**: "İlk öğrencimi ekle". Gerekirse ilk kullanımda bir kez gösterilen bağlamsal ipuçları.
10. **Boş ekranlar:** Her boş liste ne olduğunu söyler, kısa bir açıklama yapar ve büyük bir düğme sunar. Örnek: "Henüz öğrenci eklemediniz. Öğrencilerinizi ekleyince burada listelenir. [Öğrenci ekle]"
11. **Tutarlılık:** Bir terim sözlüğü tutulur (Öğrenci, Ders, Ödeme, Yedek, Hatırlatma) ve her yerde aynı kelime kullanılır. Ana düğme hep aynı yerde (ekranın altında) ve aynı renktedir.
12. **Tarih ve saat:** "15 Aralık Salı · 17:30", "Bugün", "Yarın"; 24 saat biçimi; gün adları tam yazılır; hafta pazartesiyle başlar. Ders günü 7 büyük gün düğmesiyle, saat 07:00–22:00 arası yarım saat aralıklı büyük bir listeyle seçilir; listede "Başka saat yaz" seçeneği de bulunur.
13. **Sayılar:** `type="text" inputmode="numeric"` kullanılır; ücretler tam TL olarak tutulur ve "1.250 TL" diye gösterilir. Telefon numarasındaki boşluk ve tireler sessizce temizlenir.
14. **Kayıt geri bildirimi:** Otomatik kayıt yok; ekranın altına sabitlenmiş büyük bir **"Kaydet"** düğmesi var. Kayıttan sonra listeye dönülür, yeni öğe vurgulanır ve yeşil bir şerit görünür: "Kaydedildi. Bilgiler bu telefonda saklandı." (`role="status"`). Şerit en az 10 sn ya da bir sonraki işleme kadar ekranda kalır. Kaydedilmemiş değişiklik varsa çıkarken uyarı verilir: "Değişiklikler kaydedilmedi. [Kaydet] [Kaydetmeden çık]". Ayarlar'da "Son yedek: 5 gün önce" bilgisi bulunur.
15. **Dil:** "Siz" hitabı, kısa cümleler. Teknik terim kullanılmaz (PWA, önbellek, JSON, senkronizasyon yok). Sayfada `<html lang="tr">` tanımlanır; büyük harfe çevirmede `toLocaleUpperCase('tr-TR')`, sıralamada `localeCompare(…, 'tr')` kullanılır (i/İ ve ı/I doğru çalışsın diye).

---

## 2. PWA kurulumu ve depolama (2026)

### 2.1 Ana ekrana ekleme: durum

- **Android Chrome:** Kurulabilirlik şartları şunlar: HTTPS; manifest'te `name`/`short_name`, 192 ve 512 px simgeler, `start_url` ve `display: standalone` ya da `fullscreen` ya da `minimal-ui`; kullanıcının sayfaya en az bir kez dokunmuş ve en az 30 sn geçirmiş olması. Service worker artık zorunlu şartlar arasında sayılmıyor [40]. Chrome, bu şartlar sağlanınca `beforeinstallprompt` olayını tetikliyor [40][41].
- **`beforeinstallprompt` desteği:** Chrome Android, Edge ve Samsung Internet destekliyor; **Safari (iOS) ve Firefox desteklemiyor** [42]. Bu olay standartlaşmış değil; MDN uygulama içi kurulum için yeni `<install>` elemanını ya da `navigator.install()`'ı öneriyor [41]. Ancak Mayıs 2026 itibarıyla bunlar yalnızca **Chrome/Edge 148–153 deneme sürümünde (origin trial)** [43]. Pratikte Android'de `beforeinstallprompt`, iPhone'da ise görsel talimat kullanılmalı.
- **iOS 26 ve sonrası:** "Ana Ekrana Ekle" ile eklenen **her site varsayılan olarak web uygulaması olarak açılıyor**. Safari'de kurulabilirlik için artık hiçbir şart yok; kullanıcı ekleme sırasında "Web Uygulaması Olarak Aç" anahtarını kapatabiliyor [38]. Eylül 2026'da çıkan Safari 27 / iOS 27 sürüm notlarında bu akışta bir değişiklik görünmüyor [39].
- **Kritik iOS ayrıntısı:** Ana ekrandaki web uygulamasının depolaması **Safari'den ayrı**. WebKit bunun "tasarım gereği" olduğunu söylüyor: ana ekran uygulamaları tarayıcıyla ortak durumu olmayan, yalıtılmış uygulamalar [49]. Yani Safari sekmesinde girilen veriler, ana ekrana eklenen uygulamada **görünmez**.

### 2.2 Türkçe adım adım talimatlar

**Android, Chrome (önerilen yol)** [35]:

1. **Chrome**'u açın ve uygulamanın adresine gidin.
2. Adres çubuğunun sağındaki **⋮ (Diğer)** simgesine dokunun.
3. **"Yükle ve kısayol oluştur"** seçeneğine, ardından **"Yükle"**ye dokunun. Eski Chrome sürümlerinde bu seçeneğin adı "Uygulamayı yükle" ya da "Ana ekrana ekle" olabilir.
4. Ana ekranda çıkan **"Ders Takibi"** simgesine dokunarak açın. Bundan sonra uygulamayı hep bu simgeden açın.

Uygulama içinde Chrome kurulum penceresini açan bir **"Telefona uygulama olarak ekle"** düğmesi de bulunacak (`beforeinstallprompt`).

**iPhone, iOS 26 / 27 (Safari)** [36]:

1. **Safari**'yi açın ve uygulamanın adresine gidin.
2. Alttaki **"•••" (Sayfa Menüsü)** düğmesine, ardından **"Paylaş"**a dokunun. Sekme çubuğunuz üstte ya da alttaysa doğrudan **Paylaş** düğmesine (yukarı ok çıkan kare) dokunun.
3. Listeyi aşağı kaydırıp **"Ana Ekrana Ekle"**ye dokunun. Seçenek görünmüyorsa listenin en altındaki "Eylemleri Düzenle"den ekleyin.
4. **"Web Uygulaması Olarak Aç"** anahtarının **açık** olduğundan emin olun.
5. Sağ üstteki **"Ekle"**ye dokunun.

**iPhone, iOS 17 / 18 (Safari)** [37]:

1. **Safari**'yi açın ve uygulamanın adresine gidin.
2. Menü çubuğundaki **Paylaş** düğmesine (yukarı ok çıkan kare) dokunun.
3. Aşağı kaydırıp **"Ana Ekrana Ekle"**ye dokunun.
4. **"Ekle"**ye dokunun.

> Talimat metnine eklenecek uyarı: **"iPhone'da önce uygulamayı ana ekrana ekleyin, bilgilerinizi ondan sonra girin. Safari'de girilen bilgiler ana ekrandaki uygulamaya taşınmaz."**

### 2.3 Depolama limitleri, kalıcılık ve silinme

- **localStorage:** Kaynak başına (origin) yaklaşık **5 MiB**. Senkron çalışıyor, yalnızca metin tutabiliyor. web.dev ana iş parçacığını bloke ettiği için kaçınılmasını söylüyor [44][45].
- **IndexedDB kotası:** Chrome'da kaynak başına diskin **%60**'ına kadar. Safari 17 ve sonrasında tarayıcı uygulamalarında kaynak başına yaklaşık **%60** (tüm kaynaklar toplamda %80). Firefox'ta "best-effort" modda diskin %10'u ya da 10 GiB'den küçük olanı [44][47]. WebKit'e göre ana ekran web uygulamaları da tarayıcıyla **aynı kotayı** alıyor [47]. Bizim verimiz (yüzlerce KB) için kota sorun değil; asıl risk **silinme**.
- **Silinme kuralları:** Disk dolarsa tarayıcılar en uzun süredir kullanılmayan kaynağın **tüm verisini birden** siliyor (LRU, ya hep ya hiç). "Kalıcı" (persistent) işaretli kaynaklar bu silmeden muaf [44][47].
- **`navigator.storage.persist()`:** Chrome bu isteği istem göstermeden **sezgisel kurallarla** onaylıyor ya da reddediyor. Kurallar: site ile etkileşim düzeyi, sitenin **kurulmuş ya da yer imlerine eklenmiş** olması, bildirim izni verilmiş olması. Firefox kullanıcıya soruyor. Safari 17 ve sonrası da sezgisel karar veriyor ve WebKit'in verdiği örnek ölçüt sitenin **ana ekran web uygulaması** olarak açılıp açılmadığı [46][47]. İstek bir kullanıcı hareketinin içinde yapılmalı, sayfa yüklenirken yapılmamalı [46].
- **Safari'nin 7 gün kuralı:** Safari, kullanıcının **7 günlük Safari kullanımı** boyunca hiç etkileşime girmediği sitelerin script ile yazılan tüm verisini siliyor (IndexedDB, localStorage, service worker ve önbelleği). WebKit'in ifadesi şöyle: ana ekrana eklenen web uygulamaları "Safari'nin parçası değil ve kendi kullanım günü sayaçları var"; bu sayaç uygulamanın gerçek kullanımıyla sıfırlanıyor ve WebKit bu verilerin silinmesini beklemiyor [48]. web.dev bunu daha net söylüyor: ana ekrana yüklenen PWA'larda bu sınır **uygulanmıyor** [45]. Kısacası iPhone'da **ana ekrana eklemek veri güvenliği için şart**.
- **Kullanıcı kaynaklı silinme:** Kullanıcı Chrome'da "Tarama verilerini temizle → Çerezler ve site verileri" seçeneğini kullanırsa ya da iPhone'da ana ekran uygulamasını silerse veriler **gider**. Bu yüzden düzenli dosya yedeği şart.

### 2.4 Sunucusuz yedekleme: dosya paylaşma ve indirme

- **Web Share API Level 2 (dosya paylaşma):** `navigator.canShare({files})` ve `navigator.share({files})`. Chrome Android, Samsung Internet (11.1 ve sonrası) ve iOS/macOS Safari (14 ve sonrası) destekliyor; masaüstü Chrome'da 89'dan beri var; **Firefox Android desteklemiyor** [52]. Kullanım şartları: HTTPS, bir kullanıcı hareketi (düğmeye dokunma) ve `canShare` ile önceden kontrol [50][51].
- **Dosya türü kısıtı (önemli):** MDN'nin "genellikle paylaşılabilir" listesinde PDF, ses, görüntü, video ve **metin dosyaları (.txt, .csv, .html, .css)** var; **.json yok** [51]. web.dev de Chromium'un yalnızca belirli türlere izin verdiğini yazıyor [50]. Bu yüzden yedek dosyası **`.txt` uzantılı ve `text/plain`** olarak üretilmeli; içerik yine JSON olur.
- **Geri dönüş (fallback):** `<a download>` ve `URL.createObjectURL(blob)` [53]. iOS'ta ana ekran uygulamasındaki `download` özelliği iOS 14.3 civarında düzeltilmiş [54]. Ancak iOS 16.7–18.4'te ana ekran uygulamasından yapılan indirmelerin içinden çıkılamayan bir "Şurada aç…" ekranında takılıp uygulamanın kapatılmasını gerektirdiği açık bir hata kaydı var [55]. Sonuç: **iPhone'da indirme yerine Web Share kullanılmalı.**
- **Paylaşım sonucu hakkında uyarı:** `navigator.share()` kullanıcı bir hedef seçtiğinde başarıyla sonuçlanır; dosyanın gerçekten gönderilip gönderilmediğini bilemeyiz. Bu yüzden mesaj "Yedek kaydedildi" değil, **"Yedek dosyası gönderildi"** olmalı.
- **Geri yükleme:** `<input type="file" accept=".txt,.json,text/plain,application/json">` Android'de sistem dosya seçicisini (İndirilenler, Drive vb.), iPhone'da Dosyalar uygulamasını açar. Dosya okunur, doğrulanır, bir özet gösterilir ve kullanıcı onaylar.

**Kararımız (PWA ve depolama):**

1. **Kurulum:** Android'de `beforeinstallprompt` ile uygulama içinde **"Telefona uygulama olarak ekle"** düğmesi; olay gelmezse 2.2'deki resimli Türkçe talimat. iPhone'da tarayıcı Safari olmalı; standalone modda değilse ekranın üstünde kalıcı bir şerit: "Bu uygulamayı ana ekrana ekleyin. Bilgilerinizin güvende kalması için gereklidir. [Nasıl?]". Kontrol: `matchMedia('(display-mode: standalone)').matches || navigator.standalone === true`.
2. **iPhone'da sıra:** Uygulama Safari sekmesinde açılmışsa ve henüz veri yoksa veri girişinden **önce** ana ekrana ekleme talimatı gösterilir. Veri varsa ve standalone değilse yedek alma ve aktarma yolu (yedek → geri yükle) anlatılır.
3. **Depolama:** **IndexedDB** kullanılır (Dexie ya da `idb-keyval`); localStorage yalnızca küçük ayarlar için. Manifest `display: "standalone"`, `lang: "tr"`. Service worker uygulama dosyalarını önbelleğe alır (vite-plugin-pwa) ve uygulama çevrimdışı çalışır.
4. **Kalıcılık:** İlk "Kaydet" dokunuşunda `navigator.storage.persisted()` kontrol edilir; değilse `navigator.storage.persist()` çağrılır. Sonuç Ayarlar'da sade dille gösterilir: "Bu telefon bilgilerinizi kalıcı olarak saklıyor: Evet". Reddedilirse uygulama kurulduktan sonra tekrar denenir.
5. **Yedek dosyası:** Adı `ozel-ders-yedek-2026-12-12.txt`, türü `text/plain`, içeriği `{ uygulama, surum, olusturma, veri }` şeklinde JSON.
6. **"Yedek al" düğmesi:** Önce `canShare` ve `share({ files: [file] })` denenir; `text` ve `title` alanları eklenmez çünkü bazı hedeflerde ayrı bir mesaj olarak gidiyor. `AbortError` gelirse sessizce geçilir. Paylaşım yoksa `<a download>` kullanılır. Önerilen hedefler, alışkanlık sırasıyla: **WhatsApp'ta kendine mesaj**, **e-posta ile kendine gönderme**, **Google Drive'a kaydet** / **Dosyalar'a Kaydet**.
7. **Yedek hatırlatma:** Son yedekten **7 gün** geçtiyse ana ekranda kapatılabilen sarı bir şerit: "Son yedeğiniz 9 gün önce alındı. [Şimdi yedek al]". Ayarlar'da "Son yedek: …" bilgisi bulunur.
8. **Geri yükleme:** "Yedekten geri yükle" seçilir, dosya seçilir ve özet gösterilir ("12 öğrenci, 340 ders, son kayıt 10 Aralık 2026"). Onay penceresi: "Telefondaki mevcut bilgilerin yerine bu yedek yüklensin mi?" Düğmeler "Yedeği yükle" ve "Vazgeç". Yüklemeden önce mevcut veri otomatik olarak bir "geri yükleme öncesi" kopyasına alınır. Bozuk ya da başka bir uygulamaya ait dosyada mesaj: "Bu dosya bu uygulamanın yedeği değil. Adı 'ozel-ders-yedek' ile başlayan dosyayı seçin."

```js
// Yedek al: önce paylaşım, olmazsa indirme
export async function yedekAl(veri) {
  const tarih = new Date().toISOString().slice(0, 10);
  const ad = `ozel-ders-yedek-${tarih}.txt`;
  const icerik = JSON.stringify({ uygulama: 'ozel-ders-takibi', surum: 1, olusturma: new Date().toISOString(), veri });
  const dosya = new File([icerik], ad, { type: 'text/plain' });

  if (navigator.canShare?.({ files: [dosya] })) {
    try { await navigator.share({ files: [dosya] }); return 'gonderildi'; }
    catch (e) { if (e.name === 'AbortError') return 'vazgecildi'; /* diğer hatalarda indirmeye düş */ }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(dosya), download: ad });
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return 'indirildi';
}

// Kalıcı depolama: bir kullanıcı hareketinin içinde çağırın
export async function kaliciDepolamaIste() {
  if (!navigator.storage?.persist) return false;
  return (await navigator.storage.persisted()) || navigator.storage.persist();
}
```

---

## 3. Push sunucusu olmadan ders hatırlatmalarını telefona almak

### 3.1 Seçenekler ve 2026 durumu

**(a) `.ics` dosyası (haftalık RRULE ve VALARM)**

- **Google Takvim (Android):** Resmi yardım sayfası içe aktarmayı yalnızca **bilgisayarda** anlatıyor [56]. 2015'ten beri Android uygulaması "Gmail'den ve diğer uygulamalardan gelen .ics dosyalarını" içe aktarabiliyor [58]. Ekim 2025'te (v2025.41) gelen sürümde dosya yöneticisinden açılan `.ics` için bir "Etkinlikler eklensin mi?" penceresi ve birden çok etkinliği içe aktarma desteği eklendiği bildiriliyor. Bu bilgi resmi bir duyuru değil, uygulama kodunun incelenmesine dayanıyor; tekrarlayan etkinlik ve alarm desteğinden söz edilmiyor [57].
- **VALARM sorunu:** Google Takvim'in içe aktarılan dosyadaki VALARM'ları **yok sayabildiğine** dair çok sayıda kullanıcı bildirimi var; resmi bir açıklama yok. Bu durumda hatırlatma kurulmamış olabilir.
- **Samsung Takvim:** `.ics` dosyası açılınca etkinlikler ekleniyor. Ancak bazı kullanıcılar bunun **ayrı bir yerel takvim** oluşturduğunu, bazıları ise doğrudan içe aktarma yolu bulamadığını yazıyor; resmi bir belge yok [59].
- **iPhone (Takvim):** Sunucudan `text/calendar` olarak gelen `.ics` Safari'de açılınca etkinlik önizlemesi ve takvime ekleme seçeneği çıkıyor. Ancak **istemcide üretilen** (blob ya da data URI) `.ics` dosyalarında, özellikle **ana ekran web uygulamasında**, "hiçbir şey olmuyor" bildirimleri var. Apple forumunda 2024 tarihli, yanıtsız bir başlıkta React PWA'dan "Apple Takvim'e ekle" işleminin iPhone'da sessizce başarısız olduğu anlatılıyor [62]. iOS'ta ana ekran uygulamasından yapılan indirmeler ayrıca takılma hatasına açık [55].
- **Dosya kuralları (RFC 5545) [63]:** Satır sonları **CRLF**, satırlar 75 oktette katlanır, her etkinlikte `UID` ve `DTSTAMP` zorunlu, virgül ve noktalı virgül kaçışlanır, VALARM'da `ACTION:DISPLAY`, `DESCRIPTION` ve `TRIGGER:-PT30M` bulunur.

**(b) Google Takvim "etkinlik ekle" şablon bağlantısı**

- Biçim: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=YYYYMMDDTHHMMSS/YYYYMMDDTHHMMSS&ctz=Europe/Istanbul&details=…&location=…&recur=RRULE:…` [60].
- **`recur` çalışıyor mu?** Topluluk belgesine göre `recur` parametresi RFC 5545 kuralı kabul ediyor ve istemci tarafındaki derin bağlantı ayrıştırıcısından **bağımsız** işleniyor [60]. Michigan Üniversitesi'nin bilgi bankasında `&recur=RRULE:FREQ=MONTHLY;…` içeren çalışan bir örnek var [61]. Bu parametre Google tarafından **resmi olarak belgelenmemiş**.
- **Android:** `render` biçiminin Android'de etkinlik düzenleyicisine ulaşan tek biçim olduğu bildiriliyor; `eventedit` biçimi uygulamayı açıyor ama yeni etkinlik oluşturma ekranını açmıyor [60]. Tekrarlama kuralının Android uygulamasında da korunduğu **test edilmeli**.
- **Hatırlatma:** Bağlantıyla oluşturulan etkinlik kullanıcı arayüzünden oluşturulmuş sayıldığı için takvimin **varsayılan bildirimi** (genellikle "30 dakika önce") uygulanır. Bu varsayılan değiştirilebiliyor [68]. Hatırlatma için kullanılan `erem` parametresi güvenilir değil [60].
- Kullanıcı açılan ekranda "Her hafta Salı" bilgisini **görerek** "Kaydet"e basıyor. Bu, kaygıyı azaltan ve doğrulanabilir bir adım.

**(c) Notification Triggers ve zamanlanmış yerel bildirimler**

- Chrome'un `TimestampTrigger` (Notification Triggers) API'sinin **geliştirilmesi sona erdi**; gerekçe, platformlar arasında tutarlı ve güvenilir bir deneyim sunulamaması [64].
- **Periodic Background Sync:** Yalnızca kurulmuş PWA'da çalışıyor. Zamanlamayı tarayıcı belirliyor (etkileşim puanı, güç durumu, ağ); olay "tarayıcının seçtiği bir zamanda" tetikleniyor. Belirli saatte hatırlatma için **uygun değil** [65].
- **Web Push:** iOS 16.4 ve sonrasında yalnızca ana ekrana eklenmiş uygulamalarda çalışıyor ve **bir push sunucusu** gerektiriyor [66]. Sunucusuz mimarimizle uyumlu değil.
- Sonuç: 2026'da tarayıcıda, sunucu olmadan, **belirli bir saatte güvenilir yerel bildirim kurmanın yolu yok**.

**(d) Diğer gerçekçi seçenekler**

- **Android `intent:` bağlantıları** (ör. takvime ekleme ya da alarm kurma): Chrome yalnızca `BROWSABLE` kategorisine sahip aktiviteleri açabiliyor [67]. Takvim ekleme ve alarm kurma ekranlarının bu kategoriyi taşıyacağı garanti değil. Kırılgan olduğu için önerilmez.
- **Uygulama içinde "Bugün" ekranı:** Uygulama açıldığında bugünün ve yarının dersleri en üstte görünür. Bildirim değil ama güvenilir bir tamamlayıcı.
- **Elle kurulum rehberi:** Telefonun kendi takviminde "Tekrarla: Her hafta" ve "Bildirim: 30 dk önce" adımlarını gösteren resimli kısa bir rehber. Her şey başarısız olursa kullanılacak son çare.
- **Saat dilimi:** Türkiye 2016'dan beri yaz saati uygulamadan sürekli **UTC+3** [69]. `.ics` dosyasında `TZID=Europe/Istanbul` ve küçük bir VTIMEZONE bloğu kullanmak en doğrusu.

**Kararımız (hatırlatmalar):**

1. **Android'de birincil yol:** Her haftalık dersin yanında büyük bir **"Takvime ekle"** düğmesi bulunur. Düğme Google Takvim şablon bağlantısını açar: `action=TEMPLATE`, `ctz=Europe/Istanbul`, `recur=RRULE:FREQ=WEEKLY;BYDAY=TU`. Kullanıcı açılan ekranda "Her hafta" bilgisini görüp **"Kaydet"**e basar; hatırlatmayı takvimin varsayılan "30 dakika önce" bildirimi sağlar. Bağlantı `<a href target="_blank" rel="noopener">` ile açılır.
2. **İkincil yol (iPhone, Samsung Takvim, toplu aktarma):** **"Tüm dersleri takvime aktar"** düğmesi tek bir `.ics` dosyası üretir. Dosyada her ders için `RRULE:FREQ=WEEKLY;BYDAY=..`, isteğe bağlı `UNTIL` (dönem sonu) ve `VALARM TRIGGER:-PT30M` bulunur. Android'de dosya paylaşılır ya da indirilir; kullanıcı açar ve Takvim'i seçer. iPhone'da dosya Web Share ile "Dosyalar'a Kaydet" ya da kendine e-posta yoluyla gönderilir ve oradan açılır. **Test edilmeli:** iPhone'un ana ekran uygulamasında blob ile üretilen `.ics` akışı çalışmazsa elle kurulum rehberi gösterilir.
3. **Kurulum günü kontrol listesi:** Onun telefonunda bir dersi bağlantıyla eklemek, takvimde **"Her hafta"** ve **"30 dakika önce"** ayarlarını görmek, bir test etkinliğiyle bildirimin geldiğini doğrulamak.
4. Notification Triggers, Periodic Sync, Web Push ve `intent:` bağlantıları **kullanılmaz**.
5. Uygulama içinde "Bugün / Yarın" ders listesi ana ekranın en üstünde yer alır.
6. Bir ders silinir ya da saati değişirse ekranda şu uyarı görünür: "Takviminizdeki eski etkinliği de silmeyi unutmayın." Uygulama telefonun takvimini değiştiremez; kullanıcıya bunu açıkça söyleriz.

```js
// Google Takvim şablon bağlantısı (haftalık ders)
export function takvimLinki({ baslik, aciklama, baslangic /* '20261215T170000' */, bitis, gunKodu /* 'TU' */ }) {
  const p = new URLSearchParams({
    action: 'TEMPLATE', text: baslik, details: aciklama ?? '',
    dates: `${baslangic}/${bitis}`, ctz: 'Europe/Istanbul',
    recur: `RRULE:FREQ=WEEKLY;BYDAY=${gunKodu}`,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
```

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Ozel Ders Takibi//TR
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VTIMEZONE
TZID:Europe/Istanbul
BEGIN:STANDARD
DTSTART:19700101T000000
TZOFFSETFROM:+0300
TZOFFSETTO:+0300
TZNAME:+03
END:STANDARD
END:VTIMEZONE
BEGIN:VEVENT
UID:ders-ayse-sali-1700@ozel-ders-takibi
DTSTAMP:20261212T090000Z
DTSTART;TZID=Europe/Istanbul:20261215T170000
DTEND;TZID=Europe/Istanbul:20261215T180000
RRULE:FREQ=WEEKLY;BYDAY=TU
SUMMARY:Matematik dersi - Ayşe
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Ders 30 dakika sonra
TRIGGER:-PT30M
END:VALARM
END:VEVENT
END:VCALENDAR
```

(Satır sonları CRLF olmalı. Dosya `text/calendar;charset=utf-8` türünde ve `.ics` uzantılı üretilir. Paylaşım listesinde `.ics` bulunmadığı için Web Share'de reddedilirse indirmeye düşülür [51].)

---

## 4. WhatsApp click-to-chat

### 4.1 Kurallar

- **Biçim (resmi):** `https://wa.me/<numara>` ve önceden doldurulmuş mesaj için `https://wa.me/<numara>?text=<urlencoded-metin>`. Numara **uluslararası biçimde** ve tam yazılır; **baştaki sıfır, parantez ve tire olmaz**. Resmi "yanlış" örneği `+001-(XXX)XXXXXXX` olduğu için **"+" işareti de konmaz**. Metin URL kodlamalı olmalı (boşluk `%20`). Mesaj sohbet kutusuna yazılmış gelir ve **kullanıcı kendisi "Gönder"e basar**. Numarasız `https://wa.me/?text=…` biçimi kişi seçme listesini açar [70].
- **Türkiye numaraları:** Ülke kodu **90**, yurt içi ön ek **0**, uluslararası ön ek **00**, ulusal numara **10 hane**. Cep telefonları **5xx** ile başlar [73]. Örnekler: "0532 123 45 67", "+90 532 123 45 67", "0090 532…" ve "532 123 45 67" hepsi **905321234567** olur.
- **Satır sonu ve özel karakterler:** `encodeURIComponent` satır sonunu `%0A`'ya, Türkçe karakterleri ve emojileri UTF-8 yüzde kodlamasına çevirir [74]. `URLSearchParams` boşluğu `+` olarak kodladığı için **metinde onun yerine `encodeURIComponent`** kullanılmalı (WhatsApp örnekleri `%20` kullanıyor [70]).
- **Biçimlendirme:** `*kalın*`, `_italik_`, `~üstü çizili~`, "- " ile başlayan listeler ve "1. " ile başlayan numaralı listeler mesaj içinde çalışır [71].
- **Uzunluk:** `?text=` için resmi bir sınır yok. Meta, QR kodu ve kısa bağlantılardaki önceden doldurulmuş mesajlar için **140 karakter** sınırı belgeliyor [72]; düz `wa.me` bağlantılarında bu sınırın geçerli olduğu belgelenmemiş. Uzun aylık özetler mümkün; yine de mesajı **birkaç yüz karakterde** tutmak ve cihazda test etmek güvenli yol.
- **Masaüstü ve mobil:** Resmi SSS bu özelliğin telefonda ve WhatsApp Web'de çalıştığını söylüyor [70]. Masaüstünde bağlantı bir ara sayfa açıyor ve oradan WhatsApp Masaüstü ya da WhatsApp Web'e geçiliyor (üçüncü taraf kaynaklar, resmi belgede yok). Android'de `wa.me` doğrudan WhatsApp uygulamasını açar. iPhone ana ekran uygulamasında bağlantının WhatsApp'a geçişi **test edilmeli**.

**Kararımız (WhatsApp):**

1. Numara **kaydederken** normalleştirilir ve iki biçimde saklanır: ham hali (gösterim için, "0532 123 45 67") ve normalleştirilmiş hali (`905321234567`).
2. Türkiye cep numarası kontrolü `^905\d{9}$`. Uymazsa uyarı verilir ama kayıt engellenmez: "Bu numara cep telefonu gibi görünmüyor. WhatsApp mesajı gitmeyebilir."
3. Yabancı numaralarda "+" ile başlayan girişin rakamları olduğu gibi alınır.
4. Mesajlar hazır şablonlardan (ders hatırlatma, ödeme özeti, aylık rapor) oluşturulur, `*kalın*` ve satır sonu kullanılır. Kullanıcı mesajı WhatsApp'ta **görüp kendisi gönderir**. Arayüzdeki açıklama: "WhatsApp açılacak, mesajı kontrol edip Gönder'e basın."
5. Düğme metni "WhatsApp'ta gönder"; simge ve yazı birlikte.

```js
// "0532 123 45 67" -> "905321234567"
export function trTelefonNormallestir(giris) {
  const ham = String(giris ?? '').trim();
  let d = ham.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);                          // 0090... -> 90...
  if (ham.startsWith('+') && !d.startsWith('90')) return d.length >= 8 ? d : null; // yabancı numara
  if (d.length === 11 && d.startsWith('0')) d = '90' + d.slice(1);  // 0532... -> 90532...
  else if (d.length === 10 && d.startsWith('5')) d = '90' + d;      // 532... -> 90532...
  return /^90\d{10}$/.test(d) ? d : null;
}
export const cepMi = (n) => /^905\d{9}$/.test(n);

export function whatsappLinki(numara, metin) {
  return `https://wa.me/${numara}?text=${encodeURIComponent(metin)}`; // \n -> %0A
}
```

---

## 5. Web Speech API (SpeechRecognition, "tr-TR")

### 5.1 Durum (Aralık 2026)

- **Destek:** caniuse'a göre Chrome masaüstü, Chrome Android ve Samsung Internet'te **kısmi** destek var (önekli `webkitSpeechRecognition`). Safari macOS 14.1 ve iOS Safari 14.5'ten beri kısmi destekliyor. **Firefox'ta varsayılan olarak kapalı; Firefox Android desteklemiyor** [76]. API "Baseline" değil [75].
- **Ağ gereksinimi:** MDN'ye göre bazı tarayıcılarda (Chrome) tanıma varsayılan olarak **sunucuda** yapılıyor: ses bir web servisine gönderiliyor ve tanıma **çevrimdışı çalışmıyor**. Cihaz üstü tanıma için `processLocally`, `SpeechRecognition.available()` ve `install()` var [75]. Chrome'un cihaz üstü tanıması **yalnızca masaüstünde** (Windows/Mac/Linux, ardından ChromeOS) çıktı; **Android planda yok**. Her dil paketi yaklaşık 60 MB [77].
- **iOS:** Safari'de çalışması için **Dikte (Siri ve Dikte)** açık olmalı. WebKit mühendisinin ifadesine göre API "SafariViewController'da ve ana ekrana eklenen web uygulamalarında şimdilik yok". Hata kaydı 2025'te de çözülmemiş haldeydi [78]. 2024 tarihli bir Apple forumu başlığı da ana ekran PWA'sında çalışmadığını doğruluyor [79]. Safari 26'da API yalnızca güvenli bağlama (HTTPS) sınırlandı [38]. iOS 26'dan beri ana ekrana eklenen her site web uygulaması olarak açıldığı için iPhone'da **bizim kullanım şeklimizde büyük olasılıkla çalışmaz**.
- **İzinler:** Chrome site başına bir kez mikrofon izni ister ve hatırlar. iOS Safari mikrofon ve konuşma tanıma için ayrıca sorabilir ve oturum başına tekrar sorabilir. İzin pencereleri teknolojiye güvenmeyen bir kullanıcı için ek kaygı kaynağı.
- **Daha iyi yol, klavyenin mikrofonu:** Gboard'da metin kutusuna dokunup klavyenin üstündeki **mikrofon simgesine** basmak ve "Şimdi konuşun" yazısı çıkınca konuşmak yeterli [80]. iOS Dikte **Türkçeyi** destekliyor, cihaz üstü dikte dahil [81]. Bu yol her metin alanında, her uygulamada aynı şekilde çalışıyor ve kullanıcının başka uygulamalardan öğrendiği bir alışkanlık.

**Kararımız (sesle yazma):**

1. **v1'de uygulamaya özel mikrofon düğmesi yok.** Not alanlarının altında küçük bir ipucu yer alır: "İpucu: Klavyedeki **mikrofon** simgesine dokunarak konuşarak yazabilirsiniz."
2. Yardım bölümüne Gboard ve iPhone Dikte için resimli kısa bir anlatım eklenir.
3. İleride eklenirse yalnızca aşamalı iyileştirme olarak eklenir. Düğme yalnızca `('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)` doğruysa ve **iOS standalone modda değilse** gösterilir. Ayarlar: `lang = 'tr-TR'`, `interimResults = false`, `continuous = false`. `not-allowed`, `network` ve `no-speech` hataları Türkçe ve sade bir mesajla karşılanır (örn. "İnternet bağlantısı gerekiyor"). Konuşma hiçbir zaman **tek** giriş yolu olmaz.

---

## 6. Rapor yazdırma ve PDF

### 6.1 Durum

- **`window.print()`:** MDN'ye göre Haziran 2023'ten beri "Baseline, yaygın destek" [82]. caniuse'a göre Chrome Android, iOS Safari, Firefox Android ve Samsung Internet'te destekleniyor [83]. Yazdırma penceresi açıkken sayfanın betikleri durur [82].
- **Android Chrome:** Yazdırma ekranında üstteki yazıcı seçicisinden **"PDF olarak kaydet"** seçilip kaydedilecek yer belirlenir. Elle yapılırsa yol şudur: ⋮ → "Paylaş" → "Yazdır" [84]. Chrome, PDF dosyasının adını `document.title` değerinden alıyor (topluluk notu) [89].
- **iPhone:** Safari'de yazdırma ekranı açılır; PDF olarak kaydetmek için "Paylaş → Seçenekler → PDF → Dosyalar'a Kaydet" gibi yollar kullanılıyor (üçüncü taraf rehber) [88]. **Ana ekran (standalone) uygulamada `window.print()`** için güncel bir resmi belge bulunamadı. Eski raporlar (iOS 9) tam ekran web uygulamasında çalışmadığını söylüyor [87]. Bu yüzden **test edilmeli**.
- **CSS:** `@page` (boyut ve kenar boşluğu) Aralık 2024'ten beri "Baseline 2024" [85]. `print-color-adjust: exact` "Baseline 2025"; eski sürümler için `-webkit-` önekli hali de yazılmalı ve kullanıcının tarayıcı ayarı yine de baskın gelebilir [86]. Safari 27'de koyu zemin üzerindeki açık renkli metnin yazdırmada görünmez olması ve animasyonlu içeriğin eksik basılması düzeltildi [39]. Yine de çıktıda **siyah metin, beyaz zemin** kullanmak en güvenli yol.

**Kararımız (yazdırma ve PDF):**

1. **Birincil paylaşım yolu:** Veli raporu ya da aylık özet **WhatsApp metni** olarak gönderilir (Bölüm 4). Bu kullanıcı için en tanıdık yol bu.
2. **İkincil yol:** "Yazdır / PDF olarak kaydet" düğmesi, yazdırmaya özel bir rapor görünümü açar ve `window.print()` çağırır. Kısa talimat gösterilir: "Açılan ekranda yazıcı yerine **'PDF olarak kaydet'**i seçin."
3. Yazdırmadan önce `document.title` geçici olarak "Ayse-Yilmaz-Aralik-2026-ders-raporu" gibi anlamlı bir ada çevrilir; `afterprint` olayında eski haline döndürülür.
4. iPhone ana ekran uygulamasında yazdırma çalışmazsa "Bu raporu Safari'de açın" bağlantısı ya da yalnızca WhatsApp metni sunulur (**test edilmeli**).
5. Yazdırma CSS'i:

```css
@media print {
  @page { size: A4; margin: 15mm; }
  nav, .alt-sekme, button, .yazdirma-yok { display: none !important; }
  html, body { background: #fff; color: #000; }
  body { font-size: 12pt; line-height: 1.4; }
  h1 { font-size: 18pt; } h2 { font-size: 14pt; break-after: avoid; }
  table { width: 100%; border-collapse: collapse; }
  thead { display: table-header-group; }      /* başlık her sayfada tekrar */
  tr, .kart { break-inside: avoid; }
  th, td { border: 1px solid #000; padding: 4pt 6pt; }
  .durum { -webkit-print-color-adjust: exact; print-color-adjust: exact; } /* renk yine de tek başına anlam taşımaz */
  a[href]::after { content: none; }
}
```

6. Rapor üst bilgisi: öğretmen adı, öğrenci adı, dönem ("1–31 Aralık 2026"), oluşturulma tarihi. Tablo sütunları: Tarih (15.12.2026), Gün, Saat, Konu/Not, Ücret, Ödendi mi (yazıyla: "Ödendi" / "Ödenmedi"). En altta toplamlar.

---

## Kaynaklar

**Yaşlı dostu UX**

1. W3C WAI — Developing Websites for Older People: How WCAG 2.0 Applies: https://www.w3.org/WAI/older-users/developing/
2. W3C WAI — Older Users and Web Accessibility: https://www.w3.org/WAI/older-users/
3. NN/g — Usability for Senior Citizens: Improved, But Still Lacking (J. Nielsen, 2013): https://www.nngroup.com/articles/usability-seniors-improvements/
4. NN/g — Usability for Older Adults: Challenges and Changes (L. Kane, 2019): https://www.nngroup.com/articles/usability-for-senior-citizens/
5. NN/g — UX Design for Seniors (Ages 65 and older) raporu: https://www.nngroup.com/reports/senior-citizens-on-the-web/
6. NN/g — Touch Targets on Touchscreens: https://www.nngroup.com/articles/touch-target-size/
7. W3C — Understanding WCAG 2.2 SC 2.5.8 Target Size (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
8. W3C — Understanding WCAG 2.2 SC 2.5.5 Target Size (Enhanced): https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html
9. W3C Mobile A11y TF — Summary of Research on Touch/Pointer Target Size: https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size
10. Apple HIG — Accessibility: https://developer.apple.com/design/human-interface-guidelines/accessibility
11. Apple HIG — Tab bars: https://developer.apple.com/design/human-interface-guidelines/tab-bars
12. Google Android Erişilebilirlik Yardımı — Touch target size: https://support.google.com/accessibility/android/answer/7101858
13. Android Developers — Navigation bar (Material 3): https://developer.android.com/develop/ui/compose/components/navigation-bar
14. NN/g — Basic Patterns for Mobile Navigation: https://www.nngroup.com/articles/mobile-navigation-patterns/
15. NN/g — Hamburger Menus and Hidden Navigation Hurt UX Metrics: https://www.nngroup.com/articles/hamburger-menus/
16. NN/g — Icon Usability: https://www.nngroup.com/articles/icon-usability/
17. NN/g — Using Swipe to Trigger Contextual Actions: https://www.nngroup.com/articles/contextual-swipe/
18. NN/g — Confirmation Dialogs Can Prevent User Errors (If Not Overused): https://www.nngroup.com/articles/confirmation-dialog/
19. NN/g — Error-Message Guidelines: https://www.nngroup.com/articles/error-message-guidelines/
20. NN/g — Mobile-App Onboarding: An Analysis of Components and Techniques: https://www.nngroup.com/articles/mobile-app-onboarding/
21. NN/g — Designing Empty States in Complex Applications: https://www.nngroup.com/articles/empty-state-interface-design/
22. NN/g — Response Times: The 3 Important Limits: https://www.nngroup.com/articles/response-times-3-important-limits/
23. W3C — Understanding SC 1.4.8 Visual Presentation: https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html
24. W3C — Understanding SC 4.1.3 Status Messages: https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html
25. W3C — Understanding SC 2.5.1 Pointer Gestures: https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html
26. W3C — Understanding SC 2.5.7 Dragging Movements: https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html
27. W3C ACT Rule — Meta viewport allows for zoom: https://www.w3.org/WAI/standards-guidelines/act/rules/b4f0c3/
28. health.gov Health Literacy Online — Use a readable font that's at least 16 pixels: https://odphp.health.gov/healthliteracyonline/design-easy-scanning/use-readable-font-thats-least-16-pixels
29. Hou, Anicetus, He (2022), Frontiers in Psychology — How to design font size for older adults (mobil sistematik derleme): https://pmc.ncbi.nlm.nih.gov/articles/PMC9376262/
30. Chrome for Developers — Respect Operating System Text Scale: https://developer.chrome.com/docs/modern-web-guidance/guides/accessibility/respect-os-text-scale
31. MDN — `<meta name="text-scale">`: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/text-scale
32. Adrian Roselli — Honoring Mobile OS Text Size (Şubat 2026): https://adrianroselli.com/2026/02/honoring-mobile-os-text-size.html
33. GOV.UK — Why the GOV.UK Design System team changed the input type for numbers: https://technology.blog.gov.uk/2020/02/24/why-the-gov-uk-design-system-team-changed-the-input-type-for-numbers/
34. MDN — Intl.DateTimeFormat: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat

**PWA kurulumu ve depolama**

35. Google Chrome Yardım (TR) — Progresif web uygulamalarını kullanma (Android): https://support.google.com/chrome/answer/9658361?hl=tr&co=GENIE.Platform%3DAndroid
36. Apple iPhone Kullanma Kılavuzu (TR) — iPhone'daki Safari'de bir web sitesini uygulamaya dönüştürme (iOS 26): https://support.apple.com/tr-tr/guide/iphone/iphea86e5236/ios
37. Apple iPhone Kullanma Kılavuzu (TR) — iOS 18, ana ekrana web sitesi simgesi ekleme: https://support.apple.com/tr-tr/guide/iphone/iph42ab2f3a7/18.0/ios/18.0
38. WebKit — WebKit Features in Safari 26.0: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
39. Apple — Safari 27 Release Notes (14 Eylül 2026): https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes
40. web.dev — What does it take to be installable?: https://web.dev/articles/install-criteria
41. MDN — Window: beforeinstallprompt event: https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeinstallprompt_event
42. caniuse — beforeinstallprompt: https://caniuse.com/mdn-api_window_beforeinstallprompt_event
43. Chrome for Developers — Install web apps with the new HTML install element (12 Mayıs 2026): https://developer.chrome.com/blog/install-element-ot
44. MDN — Storage quotas and eviction criteria: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
45. web.dev — Storage for the web: https://web.dev/articles/storage-for-the-web
46. web.dev — Persistent storage: https://web.dev/articles/persistent-storage
47. WebKit — Updates to Storage Policy (Safari 17, 2023): https://webkit.org/blog/14403/updates-to-storage-policy/
48. WebKit — Full Third-Party Cookie Blocking and More (7 gün kuralı, 2020): https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
49. WebKit Bug 181849 — "Add to homescreen" apps don't share storage with Safari: https://bugs.webkit.org/show_bug.cgi?id=181849
50. web.dev — Integrate with the OS sharing UI with the Web Share API: https://web.dev/articles/web-share
51. MDN — Navigator.share() (paylaşılabilir dosya türleri): https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
52. caniuse — navigator.share files parametresi: https://caniuse.com/mdn-api_navigator_share_data_files_parameter
53. web.dev — How to share files: https://web.dev/articles/files/share-files
54. WebKit Bug 209407 — Download attribute does not work when page is installed on home screen (iOS 14.3 civarında düzeldi): https://bugs.webkit.org/show_bug.cgi?id=209407
55. WebKit Bug 290847 — File downloads in iOS 18.4 Web App lead to navigation-less state: https://bugs.webkit.org/show_bug.cgi?id=290847

**Hatırlatmalar (takvim ve bildirim)**

56. Google Takvim Yardım — Import events to Google Calendar: https://support.google.com/calendar/answer/37118
57. Jetstream — Google Calendar for Android adds iCalendar (.ics) file imports (Ekim 2025): https://jetstream.blog/en/android-google-calendar-icalendar-import/
58. Google Workspace Updates (Şubat 2015) — Android'de .ics içe aktarma: https://workspaceupdates.googleblog.com/2015/02/new-views-settings-and-more-for-google.html
59. Samsung Community — How to import .ics calendar to Samsung Calendar: https://eu.community.samsung.com/t5/mobile-apps-services/how-to-import-ics-calendar-to-samsung-calendar/td-p/8569257
60. Interaction Design Foundation — add-event-to-calendar-docs (Google): https://github.com/InteractionDesignFoundation/add-event-to-calendar-docs/blob/master/services/google.md
61. University of Michigan KB — How to Create "Add to Calendar" Links (recur örneği): https://teamdynamix.umich.edu/TDClient/210/DepressionCenter/KB/ArticleDet?ID=13454
62. Apple Developer Forums — Add to apple calendar is not working react PWA app on iPhone: https://developer.apple.com/forums/thread/744029
63. RFC 5545 — iCalendar: https://www.rfc-editor.org/rfc/rfc5545
64. Chrome for Developers — Notification Triggers API (geliştirme sona erdi): https://developer.chrome.com/docs/web-platform/notification-triggers
65. Chrome for Developers — Periodic Background Sync: https://developer.chrome.com/docs/capabilities/periodic-background-sync
66. WebKit — Web Push for Web Apps on iOS and iPadOS: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
67. Chrome for Developers — Android Intents with Chrome: https://developer.chrome.com/docs/android/intents
68. Google Takvim Yardım — Change Google Calendar notifications: https://support.google.com/calendar/answer/37242
69. Wikipedia — Time in Turkey: https://en.wikipedia.org/wiki/Time_in_Turkey

**WhatsApp**

70. WhatsApp SSS — How to use click to chat: https://faq.whatsapp.com/5913398998672934
71. WhatsApp SSS — How to format your messages: https://faq.whatsapp.com/539178204879377
72. Meta for Developers — QR Codes and Short Links (140 karakter): https://developers.facebook.com/documentation/business-messaging/whatsapp/qr-codes
73. Wikipedia — Telephone numbers in Turkey: https://en.wikipedia.org/wiki/Telephone_numbers_in_Turkey
74. MDN — encodeURIComponent(): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent

**Sesle yazma**

75. MDN — SpeechRecognition: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
76. caniuse — Speech Recognition API: https://caniuse.com/speech-recognition
77. blink-dev — Intent to Ship: On-device Web Speech API: https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM
78. WebKit Bug 225298 — Speech recognition service is not available: https://bugs.webkit.org/show_bug.cgi?id=225298
79. Apple Developer Forums — Error accessing webkitSpeechRecognition() in my PWA: https://developer.apple.com/forums/thread/748048
80. Gboard Yardım — Sesle yazma: https://support.google.com/gboard/answer/2781851
81. Apple — iOS Feature Availability (Dikte, Türkçe): https://www.apple.com/ios/feature-availability/

**Yazdırma ve PDF**

82. MDN — Window: print() method: https://developer.mozilla.org/en-US/docs/Web/API/Window/print
83. caniuse — window.print: https://caniuse.com/mdn-api_window_print
84. Google Chrome Yardım (TR) — Android'de Chrome'dan yazdırma: https://support.google.com/chrome/answer/1069693?hl=tr&co=GENIE.Platform%3DAndroid
85. MDN — @page: https://developer.mozilla.org/en-US/docs/Web/CSS/@page
86. MDN — print-color-adjust: https://developer.mozilla.org/en-US/docs/Web/CSS/print-color-adjust
87. Apple Developer Forums — Print in fullscreen webapp not possible (iOS 9): https://developer.apple.com/forums/thread/22911
88. MacRumors — How to Turn Any Webpage Into a PDF on iOS: https://www.macrumors.com/how-to/turn-a-webpage-into-a-pdf
89. GitHub Gist — Chrome "Save as PDF" dosya adının `document.title`'dan gelmesi: https://gist.github.com/danielrose7/adb604b9334118d98de6e856efd043df
