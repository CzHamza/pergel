# Uluslararası Özel Ders ve Koçluk Yönetim Uygulamaları: Rakip Analizi

**Hazırlanma tarihi:** 12 Aralık 2026
**Amaç:** 8 öğrencisi olan (haftada toplam 13 saat), bazı öğrencilerine YKS koçluğu da yapan, teknolojiyle arası iyi olmayan 51 yaşındaki bir matematik öğretmeni için Türkçe, mobil öncelikli bir PWA tasarlıyoruz. Bu raporda mevcut uygulamaların neyi iyi, neyi kötü yaptığını çıkarıyoruz.

---

## Yöntem ve sınırlar

- Yalnızca kamuya açık sayfalar kullanıldı: resmi fiyat ve özellik sayfaları, yardım merkezi makaleleri, App Store ve Google Play sayfaları, Trustpilot ve inceleme sitelerinin arama motoru özetleri. APK indirilmedi, kod çözülmedi, toplu veri kazıma yapılmadı.
- Capterra, GetApp, Software Advice ve G2 otomatik erişimi bot doğrulamasıyla engelliyor. Bu sitelerdeki puanlar ve yorum eğilimleri arama özetlerinden derlendi, o yüzden sayıları **yaklaşık** kabul edin.
- Google Play sayfaları Türkiye ve ABD vitrininden okundu. Küçük uygulamalarda puan gösterilmiyor (yeterli değerlendirme yok).
- Kullanıcı yorumları özetlenerek (parafraz) aktarıldı. Raporda yalnızca bir kısa doğrudan alıntı var.
- Fiyatlar Aralık 2026 itibarıyla geçerli, vergiler hariç ve değişebilir.

---

## Kısa özet

1. **Büyük platformlar** (TutorBird, My Music Staff, Teachworks, Teach 'n Go, Fons/MakeMusic Studio, Wise, Classe365, TutorCruncher) "işletme" mantığıyla kurulmuş: çok öğretmen, şube, maaş/bordro, online kart tahsilatı, veli portalı. Tek başına 8 öğrencisi olan bir öğretmen için fazla ağırlar. Neredeyse hepsi İngilizce ve fiyatları dolar/euro ile.
2. **Ders, iptal ve telafiyi modellemede** en olgun örnekler TutorBird ve My Music Staff (devam durumları, telafi kredisi, aile cari hesabı). **Paket modelinde** en net örnek Teachworks: ön ödemeli paket bakiyesi var ve "gelmedi" olarak işaretlenen dersin paketten düşüp düşmeyeceği bir ayarla belirleniyor.
3. **Basit mobil uygulamalar** (Trakist, TutorTally, Tutor Pro, TeacherHub, TutorPal, Lessonory) doğru yöne bakıyor: hesapsız kullanım ve cihazda veri, ders başı + aylık + paket ücretin karışık kullanılabilmesi, WhatsApp şablonları. Ama hepsi çok küçük; çoğunun puanı yok ya da birkaç kişiden. Ayrıca İngilizce ağırlıklılar ve yaşlı kullanıcı düşünülerek tasarlanmamışlar.
4. **Koçluk tarafında** Paperbell (paket satışı, kalan seans, portal) ve Practice Better (program, görev, danışan günlüğü) iyi fikirler veriyor. İkisi de sağlık ve yaşam koçluğuna odaklı. **Deneme sınavı ve net takibi hiçbir uluslararası üründe yok.**
5. **Kritik bulgu:** Google Play'de Türk geliştiricilerin bize çok benzeyen uygulamaları var: Hoca, Tutor Ledger ("Özel Ders Defteri") ve TeacherHub ("Öğretmen Pro"). İndirme sayıları çok düşük. Yani fikir yeni değil ama pazar hâlâ boş. Bizi ayıracak şey şunların birleşimi olacak: yaşlı kullanıcıya uygun sade arayüz, Türkçe-önce kurgu, WhatsApp üzerinden yürüyen veli iletişimi ve YKS koçluğu (deneme neti takibi).

---

## Karşılaştırma tablosu

| Uygulama | Tür / hedef | Mobil | Türkçe arayüz | Başlangıç fiyatı | Bizim öğretmen için tahmini aylık | Telafi modeli | Ücret modelleri |
|---|---|---|---|---|---|---|---|
| TutorBird | Web; bireysel öğretmen + etüt merkezi | Native uygulama yok (mobil web) | Yok | 16,95 USD/ay | ~17 USD | Süre bazlı telafi kredisi, son kullanma tarihi, portaldan rezervasyon | Ders başı / aylık / saatlik; aile cari hesabı; fatura |
| My Music Staff | Web; müzik öğretmeni | Yok (ana ekrana kısayol öneriyor) | Yok | 16,95 USD/ay | ~17 USD | Süre bazlı (kısmi) kredi | TutorBird ile aynı + zamanlanmış otomatik fatura |
| Teachworks | Web; merkez, çok şube | Yok | Yok (yerel para/vergi ayarı var) | 16,49 USD + 0,35 USD/öğrenci-ders | ~34–36 USD (her ay değişir) | 4 temel durum; özel durum adları bu türlere bağlanır | Ders başı; ön ödemeli paket bakiyesi |
| Teach 'n Go | Web + uygulama; dil okulu | Var (Android'de web kabuğu) | Var (çok dilli) | 69 EUR/ay | 69 EUR | Tanımlanmamış | Ücret takibi; Pro'da otomatik kart/SEPA |
| MakeMusic Studio (eski Fons) | Web; müzik ve randevuyla çalışan eğitmen | Belirsiz | Yok | 19,95 USD/ay + kart komisyonu | ~20 USD + %2,9 | İptal penceresini otomatik uygular | Abonelik, ders başı, paket, tek seferlik |
| Wise | Web + uygulama; online ders işletmesi | Var | Yok | 0,69/seans (para birimi belirtilmemiş) | ~39 | Tanımlanmamış | Paket, abonelik, kullandıkça öde, ödeme planı |
| Classe365 | Okul bilgi sistemi | Var | — | 100 USD/ay + modül başı 75 USD | 175 USD+ | — | Fatura modülü |
| TutorCruncher | Özel ders ajansı | — | — | 25 GBP/ay + %2,65 kart | 25 GBP+ | — | Ön ödeme talebi, abonelik |
| Paperbell | Koç | Yok | Yok | 97 USD/ay | 97 USD | Danışan 24 saat öncesine kadar kendi erteler | Tek seferlik, taksitli paket, abonelik |
| Practice Better | Sağlık/danışmanlık pratiği | Var (Play 2,9★) | Yok | Ücretsiz (3 danışan) / 25–35 USD | 35–59 USD | — | Paket, üyelik, program |
| Trakist | iOS | Var | Belirtilmemiş | 4,99 USD/ay | 5 USD | İptal + "aralıktakileri toplu iptal" | Fatura + Stripe |
| TutorTally | iOS/Mac | Var | Belirtilmemiş | 2 öğrenci ücretsiz; 4,99 USD/ay; 59,99 USD ömür boyu | 5 USD | — | Ders başı / aylık; kısmi ödeme; devreden borç |
| Tutor Pro (7Coach) | Android/iOS | Var | Yok (İngilizce/Rusça) | 3,99 USD/ay | 4 USD | — | Ödendi/ödenmedi; "abonelik" süresi |
| TeacherHub | iOS/Android (Türk geliştirici) | Var | Var | 3,99 USD/ay | 4 USD | — | Paket + kalan seans |
| TutorPal | Android | Var | Belirtilmemiş | Ücretsiz + Premium | ? | Geç iptal uyarısı | Sabit/aylık paket, kredi |
| Lessonory | iOS | Var | Belirtilmemiş | 5 öğrenci ücretsiz; 4,99 USD/ay | 5 USD | Son kullanma tarihli telafi kredisi | Aylık veya ders başı |

---

## 1. Tam kapsamlı platformlar

### 1.1 TutorBird

- **Hedef kullanıcı:** Bireysel özel ders öğretmenleri ve etüt merkezleri. Kanadalı Port 443 Inc. yapıyor; müzik öğretmenlerine yönelik kardeş ürünü My Music Staff.
- **Temel özellikler:** Takvim ve yoklama, öğrenci ve aile kayıtları, otomatik fatura, online ödeme, gecikme ücreti otomasyonu, gelir takibi. Öğrenci/veli portalında ders notları, ödeme geçmişi, dosya paylaşımı ve isteğe bağlı kendi kendine rezervasyon var. E-posta ve SMS hatırlatma (SMS aboneliğe dahil), toplu mesaj, web sitesi oluşturucu, Google/Outlook ile çift yönlü takvim senkronu da sunuluyor.
- **Tekrarlayan ders, iptal, telafi:**
  - Öğrenciye önce varsayılan ücret ve süre tanımlanıyor. Takvimde güne dokunup "New Default Lesson" seçilince bu değerler otomatik doluyor ve haftalık tekrar işaretleniyor.
  - Yoklama durumları ve ücret kuralları:
    - Kaydedilmedi: varsayılan durum, ücret yazılır.
    - Geldi: ücret yazılır.
    - Haber vererek gelmedi: ücret yazılmaz.
    - Habersiz gelmedi: ücret yazılır.
    - Öğretmen gelmedi + telafi kredisi: ücret yazılır, öğrenciye kredi verilir.
    - Öğretmen gelmedi: ücret yazılmaz.
  - Telafi kategorisi açık olan derslerde üç durum daha çıkıyor: "kredi kullanarak geldi", "gelmedi, kredi verildi" ve "gelmedi, kredi harcandı".
  - Kredi süreye göre hesaplanıyor: 60 dakikalık kredi iki 30 dakikalık telafi dersine yetiyor.
  - Kredilere son kullanma süresi konabiliyor. Aile, portaldaki açık bir slota telafi dersi alabiliyor. İptal edilen ders otomatik olarak açık slota dönüşebiliyor.
- **Ödeme, paket, fatura:**
  - Her ailenin tek bir cari hesabı var; kardeşler aynı hesapta.
  - Faturalama türü üç seçenekli: ders başı, aylık (o ay ders varsa tek ücret) ve saatlik.
  - Yapılan ya da ücretli sayılan dersler otomatik borç kaydı oluşturuyor. Hesapta kalem kalem işlem listesi ve yürüyen bakiye var.
  - Fatura o anın "fotoğrafı" sayılıyor; sonradan değişmiyor ve gecikmiş borç bir sonraki faturaya devrediyor.
  - Online ödeme Stripe/PayPal üzerinden yapılıyor.
- **Veli iletişimi:** Portal, e-posta/SMS hatırlatma ve toplu mesaj. Velilere yönelik native uygulama yok; yorumlarda eksiklik olarak geçiyor.
- **Dikkat çeken UX desenleri:**
  - "Getting Started" rehberi üç temel adımdan oluşuyor: Öğrenciler → Takvim → Hesaplar ve Faturalar.
  - Rehberde her özelliğin isteğe bağlı olduğu sürekli vurgulanıyor (kademeli açılım).
  - Elle girilen ücretler, takvimden otomatik gelenlerden bir simgeyle ayrılıyor.
  - Bakiye tarihi ileri-geri alınarak gelecekteki borç önizlenebiliyor.
- **Yorumlar:** Capterra'da yaklaşık 4,8/5 (~270 yorum).
  - Övülenler: zaman kazandırması, otomatik fatura, destek ekibi, teknolojiyle arası iyi olmayanların da öğrenebilmesi. Capterra'daki bir yorumcu ürünü şöyle anlatıyor: "simple enough that a non-techy like me can figure it out".
  - Şikâyetler: native mobil uygulama ve aile uygulaması yok; telafi kredisi seçeneklerinin adları kafa karıştırıyor ve bazıları beklenmedik biçimde maaşa yansıyor; raporlar ve mesaj şablonları sınırlı; fiyat; bazı güncellemelere alışmak zor.
  - Trustpilot'ta (3 yorum) bir kullanıcı ödeme yöntemini değiştirince hesabına erişimini kaybettiğini anlatıyor.
- **Fiyat:** 16,95 USD/ay (1 öğretmen), her ek öğretmen 4,95 USD. Kart bilgisi istemeyen 30 günlük deneme ve 90 gün iade garantisi var. Öğrenci sayısı sınırsız.

### 1.2 My Music Staff (MMS)

- **Hedef kullanıcı:** Özel müzik öğretmenleri ve müzik okulları. TutorBird ile aynı altyapıyı ve aynı fiyatı kullanıyor.
- **Temel özellikler:** Takvim, yoklama, ders notları, otomatik fatura, online ödeme, gecikme ücreti otomasyonu, öğrenci portalı (kendi kendine planlama, kayıt ve iptal politikaları, notlar, ödeme geçmişi, dosyalar), web sitesi oluşturucu, SMS hatırlatma (dahil), çift yönlü takvim senkronu.
- **Tekrar, iptal, telafi:** TutorBird ile aynı mantık. Süre bazlı, kısmi kullanılabilen telafi kredisi var. Belirli bir tarihten sonra otomatik verilecek kredi sayısı sınırlanabiliyor.
- **Ödeme ve fatura:**
  - "Aileler ve Faturalar" ekranından otomatik faturalama açılıyor: haftalık, aylık ya da yıllık. Her aileye ayrı periyot verilebiliyor (biri 6 haftada bir, diğeri ayda bir gibi).
  - Faturalar oluşturulmadan birkaç gün önce öğretmene "oluşturulacak faturalar ve bakiyeler" listesi e-postayla geliyor. Öğretmen son kontrolü yapıp eksikleri düzeltebiliyor.
- **Veli iletişimi:** Portal, e-posta ve SMS.
- **Dikkat çeken UX desenleri:**
  - **Native uygulama yok.** Şirket resmi blog yazısıyla kullanıcıları web uygulamasını "ana ekrana eklemeye" yönlendiriyor (iPhone'da Safari → Paylaş → Ana Ekrana Ekle; Android'de Chrome menüsü → Kısayol ekle). Bu, PWA yaklaşımımız için doğrudan bir emsal.
  - Otomatik işlemlerden önce gözden geçirme adımı var.
- **Yorumlar:** Capterra'da yaklaşık 4,8/5 (~768 yorum).
  - Övülenler: her şeyin bir arada olması, fatura ve hatırlatmalar, destek, fiyatına göre değeri.
  - Şikâyetler: ara sıra hata ve yavaşlama; ilk haftalarda öğrenmesi zor; gün görünümü lokasyona göre gruplandığı için kafa karıştırıyor; çok sayıda dersi yeniden planlamak zahmetli; telafi kredisi kullanmak elle iş gerektiriyor; otomatik fatura bazı kullanıcılarda sürekli sorun çıkarıyor; ayrı bir uygulama isteniyor. Fons'a geçen bir kullanıcı MMS'i çok karmaşık bulduğunu yazmış.
- **Fiyat:** 16,95 USD/ay, ek öğretmen 4,95 USD, 30 gün deneme, 90 gün iade.

### 1.3 Teachworks

- **Hedef kullanıcı:** Etüt merkezleri; müzik, dil ve sürücü kursları; sınav hazırlık merkezleri; çok şubeli işletmeler.
- **Temel özellikler:** Bireysel ve grup ders takvimi, öğretmen müsaitliği ve oda planlama, öğretmen saat ve kazanç takibi (bordro), otomatik fatura, online ödeme, hatırlatma ve duyurular, raporlar, yerel para birimi ve vergi ayarı, çok dilli yapay zekâ destek asistanı.
- **Ders durumları:**
  - Dört durum var: Planlandı / Katıldı / İptal (öğrenci yeterince önceden haber vermiş; ücret otomatik sıfırlanır) / Kaçırıldı (geç haber verilmiş ya da hiç verilmemiş).
  - Bir eklentiyle özel durum adları tanımlanabiliyor, ama her özel durum bu dört temel türden birine bağlanmak zorunda. Böylece ücret ve maaş hesabı bozulmuyor. İyi bir kalıp: kullanıcı ismi serbestçe seçiyor, sistem anlamı sabit tutuyor.
- **Paket:**
  - Müşteri belirli sayıda ders ya da saati peşin satın alıyor.
  - "Katıldı" işaretlenen ders paketten düşüyor. Paket dersleri takvimde 0,00 olarak görünüyor, böylece çifte ücret oluşmuyor.
  - "Kaçırılan dersler paketten düşsün mü?" diye bir hesap ayarı var.
  - Düşük bakiye uyarısı ve paket yenileme akışı yardım makalesinde anlatılmıyor.
- **Veli iletişimi:** Otomatik hatırlatma ve duyurular, e-posta. Native uygulama yok. Bazı yorumcular telefon uygulaması istiyor, bazıları mobil görünümden memnun.
- **Yorumlar:** 4,5–4,8 arası, ama yorum sayıları küçük.
  - Övülenler: güvenilirlik, desteğin hızı.
  - Şikâyetler: öğrenme eğrisi, karmaşık faturalamada kurulumun uzun sürmesi, bazı işlerin elle yapılması, bazı özelliklerin hantal olması, mobil uygulamanın olmaması, daha fazla eğitim videosu isteği.
- **Fiyat:**
  - Starter 16,49 USD/ay + öğrenci-ders başına 0,35 USD. İki kişilik grup dersi iki sayılıyor; iptal edilen dersler sayılmıyor.
  - Growth 47,99 + 0,21 USD; Premium 187,99 + 0,08 USD. 21 gün deneme.
  - Bizim öğretmen ayda yaklaşık 50–56 ders yapıyor; bu da ayda ~34–36 USD eder ve tutar her ay değişir.

### 1.4 Teach 'n Go

- **Hedef kullanıcı:** Dil okulları ve kurslar (İrlanda merkezli).
- **Temel özellikler:** Yoklama, çakışmayı önleyen öğretmen ders programı, ücret takibi ve faturalama, online kayıt, veli/öğrenci portalı (program, duyuru, ödev, devam geçmişi, fatura), öğretmen portalı, grup mesajı, raporlar, yapay zekâ asistanı. Pro planda otomatik kart çekimi, SEPA ve yapay zekâyla tahsilat hatırlatmaları var. WhatsApp mesajlaşma "yakında" olarak duyurulmuş.
- **Telafi:** Kamuya açık sayfalarda bir telafi modeli anlatılmıyor. Ürün sınıf ve kurs mantığıyla kurulmuş.
- **Ödeme:** Öğrenci sayısına göre sabit abonelik; ücret takibi.
- **Dil:** Arayüz çok dilli. App Store listesinde Türkçe de var ve veliler bilgileri kendi dillerinde görebiliyor.
- **Mobil:** App Store'da 5,0 (yalnızca 2 puan), Google Play'de 10.000+ indirme. Android uygulaması web sayfasını saran bir kabuk (GoNative) ve Play sayfasında "veriler şifrelenmiyor" beyanı var.
- **Yorumlar:** Capterra'da yaklaşık 4,6–4,7 (70–83 yorum).
  - Övülenler: kurulumun kolay olması, dil okullarına özel tasarlanması, hızlı destek.
  - Şikâyetler: mobilde kullanmak rahat değil, bazı bölümlerde yön bulmak zor, WhatsApp bağlantısı yok, SMS seçeneği eski moda, raporlar sınırlı, yer yer "hâlâ gelişiyor, yarım kalmış" hissi.
- **Fiyat:** 69 EUR/ay (100 aktif öğrenciye kadar), Pro 99 EUR/ay. 14 gün deneme, 30 gün iade.

### 1.5 Fons → MakeMusic Studio

- **Durum:** Fons'u Ocak 2023'te MakeMusic satın aldı; ürün sonra "MakeMusic Studio" adıyla yeniden markalandı. Kullanıcılar aynı giriş bilgileriyle devam ediyor.
- **Hedef kullanıcı:** Müzik öğretmenleri ve randevuyla çalışan eğitmenler.
- **Temel özellikler:** Kişisel rezervasyon linki (öğrenci kendi saatini seçiyor), istenirse rezervasyon onayı, çalışma saatleri ve önceden haber kuralları, SMS ve e-postayla otomatik hatırlatma, otomatik tahsilat, QuickBooks'tan içe aktarma, nota kütüphanesi.
- **İptal:** İptal penceresi bir kez tanımlanıyor ve sistem bunu otomatik uyguluyor (geç iptalde ücret alınıyor). Telafi modeli sayfada anlatılmıyor.
- **Ödeme:** Dört model var: abonelik/aidat, ders başı, ön ödemeli paket ve tek seferlik ücret. Her öğrenciye farklı model atanabiliyor. Bir veli tek kartla birden fazla çocuğunu yönetebiliyor.
- **Dikkat çeken UX desenleri:**
  - **"Kurulum Modu" (Setup Mode):** Öğretmen her şeyi hazırlarken velilere bildirim ve ödeme kapalı kalıyor. İlk tahsilat eski düzenle hizalanıyor, böylece çifte çekim olmuyor.
  - Aileler sisteme e-posta davetiyle katılıyor.
- **Yorumlar:** Capterra'da yaklaşık 4,9/5 (~96 yorum); Trustpilot'ta 4 yorum (2020).
  - Övülenler: zaman kazancı, ödeme kovalamaktan kurtulma, destek.
  - Şikâyetler: az. Bir kullanıcı telefon takvim senkronunun kesildiğini yazmış.
- **Fiyat:** 19,95 USD/ay, ek öğretmen 4,95 USD. Kart ödemelerinde %2,9 + 0,30 USD (yurt dışı kartlarda +%1), ACH'de %1,8 komisyon. 14 gün deneme.

### 1.6 Wise (wise.live)

- **Hedef kullanıcı:** Online ve hibrit özel ders işletmeleri, dershaneler. Hindistan kökenli (Wise Leap Technologies), küresel satış yapıyor.
- **Temel özellikler:** Sanal sınıflar (Zoom entegrasyonu), canlı derste katılım yüzdesiyle otomatik yoklama, tartışma panosu, kaynak paylaşımı, ödev, otomatik notlanan çoktan seçmeli sınavlar, yapay zekâyla ders özeti ve ilerleme raporu, kendi markanla iOS/Android uygulaması, öğretmen ödemeleri.
- **Ödeme:** Paket, abonelik, kullandıkça öde ve ödeme planı (taksit) seçenekleri. Tahsilat UPI/Razorpay (rupi) ya da Stripe (dolar) ile yapılıyor. Fatura ve hatırlatmalar otomatik; şirket %0 işlem ücreti iddia ediyor.
- **Veli iletişimi:** Velilere hatırlatma gidiyor ve ilerleme raporu paylaşılabiliyor. WhatsApp Business hesabı bağlanabiliyor ve ders hatırlatmaları WhatsApp'tan gönderilebiliyor. Yabancı rakipler içinde WhatsApp'ı en ciddiye alan ürün bu.
- **Mobil:** Google Play'de 1 milyon+ indirme ve yaklaşık 4,0–4,4 puan (TR vitrininde ~1.450 yorum). App Store'da 4,6 (125 puan).
- **Yorumlar:**
  - Övülenler: otomatik yoklama, tartışma panosu, düşük internet hızında da çalışması.
  - Şikâyetler: sınıf kodunun kabul edilmemesi gibi katılma sorunları, kaçırılan sınavın sonradan çözülememesi, Zoom gecikmesi. Bazı kullanıcılar ürünü kullanmayı zor buluyor.
- **Fiyat:** Seans başına 0,69 ya da koltuk başına 0,69. Sayfada para birimi yazmıyor, büyük olasılıkla USD. Kurumsal müşterilere özel fiyat.

### 1.7 Classe365 (kısaca)

- Okul, kolej ve akademiler için kapsamlı bir öğrenci bilgi sistemi. İçinde yoklama (devamsızlıkta veliye SMS), not defteri ve karne, veli portalı, iOS/Android uygulaması ve ek modüller (ücret/fatura, CRM/kayıt) var.
- **Fiyat:** Aktif öğrenci sayısına göre; 1–100 öğrenci için 100 USD/ay. Her ek modül 75 USD/ay. 15 gün deneme.
- **Yorumlar:** Capterra'da yaklaşık 164 yorum. Şikâyetler: ileri özelliklerde öğrenme eğrisi, mobil uygulamanın web sürümüne göre kısıtlı olması, yoğun saatlerde yavaşlama, pahalı bulunması.
- **Bizim için:** Kesinlikle fazla. Alınabilecek tek fikir "devamsızlıkta veliye otomatik bildirim".

### 1.8 TutorCruncher (kısaca)

- Öğretmen ile veliyi eşleştiren özel ders ajansları için. Özellikler: müşteri adayı takibi, öğretmen ödemeleri ve bordro, bölünmüş ödeme, "credit request" (veliden ön ödeme talebi), abonelik, ders raporları, e-posta ve SMS hatırlatma (SMS mesaj başına ücretli).
- **Fiyat:** 25 GBP/ay + %2,65 kart komisyonu; Startup 60 GBP; Enterprise 200 GBP'den başlıyor. 2 hafta deneme.
- **Yorumlar:** Ön ödeme talebi ile fatura mantığının alışılmışın dışında olduğu ve öğretmen müsaitliğinin kişisel takvimden otomatik güncellenmediği söyleniyor.
- **Bizim için:** Ajans modeli tek öğretmene uymuyor. "Ön ödeme talebi" fikri ise paket modelimizle örtüşüyor.

---

## 2. Koçluk tarafı

### 2.1 Paperbell

- **Hedef kullanıcı:** Yaşam ve iş koçları, danışmanlar.
- **Temel özellikler:** Paket sayfaları ve mini web sitesi, rezervasyon ve takvim entegrasyonu, sözleşme imzalatma, anket ve formlar, müşteri portalı, notlar, grup koçluğu, dijital içerik, Zoom.
- **Paket modeli:**
  1. Peşin ödenen tek seans ya da paket.
  2. Belirli sayıda taksitle ödenen çok seanslı paket.
  3. İptal edilene kadar süren aylık abonelik. Abonelik diğer ödeme seçenekleriyle aynı pakette birleştirilemiyor.
  - Müşteri ödemeyi yaptıktan sonra kalan seansları portaldan kendisi ayırıyor. "Satın Alımlar" sayfasında kullanılmamış seans sayısı görünüyor.
  - Müşteri seanstan 24 saat öncesine kadar iptal ya da erteleme yapabiliyor; daha geç değişiklikler koç üzerinden yürüyor.
- **İletişim:** E-posta akışları, SMS hatırlatma (danışan telefonunu doğrularsa) ve portal. Danışan e-posta adresine gelen tek kullanımlık kodla giriş yapıyor.
- **Yorumlar:**
  - Övülenler: kurulumun ve paket satışının çok kolay olması, destek.
  - Şikâyetler: müşteri portalı sezgisel değil (bazı koçlar hiç kullanmıyor); danışan belge yükleyemiyor; raporlama zayıf; küçük işletmeler için pahalı.
- **Fiyat:** 97 USD/ay ya da 970 USD/yıl. Platform işlem ücreti almıyor (Stripe ücretleri ayrı). 30 gün iade.
- **Bizim için:** "Koçluk paketi" kavramı (ör. aylık YKS koçluğu = 4 görüşme + haftalık takip) ve "kalan seans" göstergesi.

### 2.2 Practice Better

- **Hedef kullanıcı:** Diyetisyen, sağlık koçu, terapist gibi danışmanlık yapan uzmanlar.
- **Temel özellikler:** Randevu, görüntülü görüşme, güvenli mesajlaşma, formlar ve not şablonları, yapay zekâ not asistanı, programlar (sabit tarihli ya da kendi hızında), danışan günlükleri (beslenme, ruh hali, alışkanlık), görevler ve ilerleme takibi, giyilebilir cihaz senkronu, paketler ve üyelikler (haftalık/aylık seans sınırıyla), SMS hatırlatma (plana göre kota ya da satın alınan kredi).
- **Paket:** Hizmetler ve programlar tek pakette toplanabiliyor; paketten ayrılan her seans sayılıyor.
- **Mobil:** Uzman ve danışan aynı uygulamayı kullanıyor. Google Play puanı yaklaşık 2,9/5 (~390 yorum). Şikâyetler: giriş ve şifre kodu sorunları, güncelleme sonrası ekranın titremesi, yardım düğmelerinin çalışmaması, seans öncesi bildirim olmaması. Web ürünü ise G2'de yaklaşık 4,7 (~297 yorum). **Ders:** Web ürünü ne kadar iyi olursa olsun mobil deneyim kötüyse algı çöküyor.
- **Web yorumları:**
  - Övülenler: her şeyin tek yerde olması, yeni danışanı hızlıca kaydetme.
  - Şikâyetler: bazıları için bunaltıcı; gezinme hantal; danışanlar için de öğrenme eğrisi var; yeni başlayanlar için pahalı; danışanların telefon tarayıcısında görüntü/ses kopması.
- **Fiyat:** Sprout ücretsiz (3 danışan); Starter yıllık ödemede 25 USD/ay (aylık 35 USD, 10 danışan); Professional ~41–59 USD; Plus ~59–89 USD; Team ~78–145 USD.
- **Bizim için:** Koçluğu "haftalık görev listesi + öğrencinin kaydettiği ilerleme + program şablonu" olarak düşünmek. YKS'ye uyarlanmış hali: haftalık soru hedefi, bitirilen konular, deneme sonuçları.

---

## 3. Basit mobil uygulamalar (bireysel öğretmen)

**Genel durum:** Bu kategori çok parçalı. Play ve App Store'da onlarca küçük uygulama var; çoğu 2024–2026 arasında çıkmış ve puanı ya hiç yok ya da birkaç kişiden. Hem yüksek puanlı hem çok indirilmiş bir "özel ders takip" uygulaması neredeyse yok. Bu başlı başına bir boşluk.

**Doğrulama notları:**
- Tam adı "Lessons Tracker" olan bir uygulama bulunamadı. Benzer adlı "Lesson Tracker Pro" sürücü kursu eğitmenleri için.
- "Teacher Aide" mevcut, ama okul öğretmenleri için bir not defteri uygulaması (bkz. 3.9).
- "Tutor Pro" ve "TutorCruncher" mevcut ve doğrulandı.

### 3.1 Trakist: For Tutors & Coaches (iOS)

- **Künye:** Wasted Pixel / Pixovations LLC; sürüm geçmişi 2022'ye uzanıyor. Puan 5,0 (14 puan).
- **Özellikler:** Tekrarlayan ders programı, erteleme ve iptal, **"aralıktaki tüm dersleri iptal et"**, **kaydırarak yoklama**, fatura ve ödeme takibi, Stripe ile tahsilat, otomatik ödeme ve fatura e-postası, ders ve ödeme hatırlatma e-postaları, bir sınıfa toplu e-posta, CSV dışa aktarma, iCloud senkronu, paylaşılabilir web profili, ana ekranda ödeme modülü.
- **Yorumlar:** Her öğrencinin durumunu görmenin çok kolaylaştığı, devam ve ödeme takibinin iyi olduğu söyleniyor. Görünür bir şikâyet yok.
- **Fiyat:** Ücretsiz indirme; 4,99 USD/ay ya da 49,99 USD/yıl.

### 3.2 TutorTally (iOS/iPad/Mac)

- **Puan:** 5,0 (5 puan).
- **Özellikler:**
  - Her öğrenci için **ders başı ya da aylık paket ücret**; iki model aynı anda kullanılabiliyor.
  - Kısmi ödeme ve açık bakiye takibi; **ödenmeyen tutar sonraki aya devrediyor**.
  - PDF fatura ve makbuz. "Nasıl ödenir" bölümüne Venmo, PayPal ya da havale bilgisi yazılıyor; uygulamanın kendisi tahsilat yapmıyor.
  - Ödeme hatırlatma ve isteğe bağlı haftalık "kim borçlu" özeti.
  - 1–4 haftada bir tekrarlayan dersler, isteğe bağlı takvim senkronu.
- **Veri:** Hesap açılmıyor. Veri cihazda duruyor ve iCloud yedeğine giriyor. Cihazlar arası senkron isteğe bağlı ve varsayılan olarak kapalı.
- **Yorumlar:** Ödemelerden komisyon almaması, sezgisel ve kolay olması, geliştiricinin hızlı dönüş yapması övülüyor.
- **Fiyat:** İlk 2 öğrenci tüm özelliklerle ücretsiz; sonrası 4,99 USD/ay, 29,99 USD/yıl ya da 59,99 USD ömür boyu.

### 3.3 Tutor Pro – CRM for teachers (7Coach; Android/iOS)

- **Künye:** Android'de 1.000+ indirme; puan gösterilmiyor. Arayüz İngilizce ve Rusça.
- **Özellikler:** Fotoğraflı ve notlu öğrenci kartı, hashtag ile gruplama, bireysel ve grup ders, izin günleri, günlük planlayıcı, yoklama, ödendi/ödenmedi takibi, "abonelik" (paket) süresi ve yenileme hatırlatması, gelir/gider/kâr analizi.
- **Fiyat:** Premium 3,99 USD/ay ya da 34,99 USD/yıl.
- **Not:** "CRM", "analitik", "kârlılık" gibi işletme dili kullanıyor. Bunlar yaşlı bir öğretmene yabancı gelecek terimler.

### 3.4 TeacherHub: Payment Tracker (iOS/Android, Türk geliştirici)

- **Künye:** Buğrahan Gülmez (ogretmenpro.com). Android'de 500+ indirme, iOS'ta 5,0 (1 puan). Türkçe dahil 30 dil.
- **Özellikler:** Birebir, grup ve kurs dersleri; ödendi/ödenmedi; paket ve kalan seans; ödev takibi; gelir raporları; **şablonlu WhatsApp hatırlatmaları**; öğrenci, ders ve ödeme geçmişini yapay zekâyla içe aktarma; **hesap açmadan demo veriyle deneme**.
- **Fiyat:** 3,99 USD/ay ya da 39,99 USD/yıl.

### 3.5 TutorPal: Lessons & Invoices (Android)

- **Künye:** Çok yeni (10+ indirme), ama gördüğümüz en ilginç veli akışlarından birine sahip.
- **Özellikler:** Öğrenci ve veli kayıtları, haftalık ya da iki haftalık ders slotları, devam ve seans durumu, iptal politikası ve **geç iptal uyarısı**, sabit veya aylık ders paketi ve kalan kredi. Premium'da PDF fatura, CSV ve aylık özet PDF var.
- **Hesapsız veli onay linki:** Öğretmen WhatsApp, SMS ya da e-postayla bir link gönderiyor. Veli uygulama kurmadan ve hesap açmadan, tarayıcıdan dersi onaylayabiliyor, iptal ya da erteleme isteyebiliyor, iptal politikasını kabul edebiliyor. Linkler gizli bir anahtarla korunuyor ve öğretmen istediği zaman geçersiz kılabiliyor.
- **Eksi:** Senkron ve veli linkleri için Google ile giriş zorunlu.

### 3.6 SessionFlow / TutorTrack (iOS)

- **Künye:** Puan yok.
- **Özellikler:** Öğrenci başına saat ücreti ve "zam zamanı" hatırlatması; tekrarlayan ders ve çakışma kontrolü; öğrencinin adresine varınca konuma dayalı "derse başla" hatırlatması; **ön ödemeli saat paketi ve düşük bakiye uyarısı**; ödendi/ödenmedi defteri ve toplu "ödendi" işaretleme; haftalık gelir tahmini; veli ve öğrenci için ücretsiz "Client" modu.
- **Fiyat:** Premium (mağazada 69 USD görünüyor), 1 hafta deneme.

### 3.7 Lessonory (iOS)

- **Fiyat:** 5 öğrenciye kadar ücretsiz; sonrası 4,99 USD/ay, 39,99 USD/yıl ya da 49,99 USD ömür boyu.
- **Telafi modeli dikkat çekici:** Devamsızlık, son kullanma tarihi olan bir telafi kredisi üretiyor. Telafi dersi yapılınca kredi düşüyor ve her öğrencinin kalan kredisi görülebiliyor.
- **Veli mesajları:** Veliye gidecek mesajlar düzenlenebilir taslak olarak hazırlanıyor; öğretmen gözden geçirip kendisi gönderiyor.

### 3.8 Lesson Manager: Fee & Schedule (Dodam & Company; Android/iOS)

- **Künye:** Android'de 10.000+ indirme, iOS'ta 2,0 (1 puan).
- **Özellikler:** Daha çok birden fazla çocuğu olan velileri hedefliyor ama öğretmenlere de hitap ediyor: haftalık görünüm ve ana ekran widget'ı, renk kodlu "bu ay ne ödenecek" panosu, tek dokunuşla devam ve ödeme kaydı, dersten 30 dakika önce hatırlatma.
- **Yorum:** Tek yorumcu potansiyeli olduğunu ama sezgisel olmadığını, arayüzde İngilizce olmayan karakterler çıktığını (yarım yerelleştirme) yazıyor.
- **Fiyat:** Plus 1,99 USD/ay ya da 19,49 USD/yıl. Uygulamada reklam var.

### 3.9 Teacher Aide Pro (Android; kapsam dışı ama doğrulandı)

- **Künye:** In Pocket Solutions. 100.000+ indirme, yaklaşık 4,0 (~900 yorum).
- **Özellikler:** Okul öğretmeni için yoklama ve not defteri, oturma planı, risk altındaki öğrenciler, Google Classroom senkronu. Ödeme ya da özel ders işletmesi tarafı yok.
- **Ders:** Uygulamayı bir öğretmen geliştirmiş; her bölüm için YouTube yardım videoları var ve geliştirici yorumlara tek tek cevap veriyor. Sonuç: uzun ömürlü bir ürün ve sadık bir kullanıcı kitlesi. Yorumlarda ara sıra çökme geçiyor ama geliştiricinin hızlı çözdüğü söyleniyor.

---

## 4. Türk geliştiricili benzer uygulamalar (yerli rakip uyarısı)

Bu rapor uluslararası ürünlere odaklanıyor, ama aramalarda Türk geliştiricilerin İngilizce listelenmiş ve bize çok yakın uygulamaları çıktı:

- **Tutor Ledger: Lesson Tracker** (Antrasit Yazılım; paket adı "ozeldersdefteri"; 10+ indirme):
  - Haftalık plan bir kez giriliyor ve 60 gün ileriye ders üretiliyor. Plan değişince gelecekteki dersler güncelleniyor, geçmiş korunuyor.
  - Durumlar: yapıldı / öğrenci iptal etti / öğretmen iptal etti / gelmedi / telafi.
  - Ücret modelleri: ders başı, saatlik, aylık sabit ve paket (ör. 10 ders; kalan ders sayısı ve yenileme uyarısıyla). Deneme dersi, indirim ve geç iptal kuralı da var.
  - Kısmi ödeme ve avans alınabiliyor; her bakiyenin nasıl hesaplandığı açıklanıyor.
  - "Bugün" ekranı ve internetsiz çalışan hatırlatmalar var.
  - WhatsApp ve SMS için hazır mesajlar: uygulama mesajı açıyor, öğretmen düzenleyip kendisi gönderiyor.
  - Çöp kutusu, güncelleme öncesi otomatik yedek, açılışta veri bütünlüğü kontrolü.
  - Hesap yok, tamamen çevrimdışı çalışıyor. Ücretsiz sürümde reklam var; Pro'da PDF, CSV ve PIN/parmak izi kilidi.
- **Hoca: Tutor Lesson Tracker** (Ali Yeşilbaş; 10+ indirme):
  - Rehberden öğrenci eklenebiliyor; listede her öğrencinin bakiye durumu (borçlu / alacaklı / denk) görünüyor.
  - Ders eklemede iki mod var: birden fazla tarihi tek seferde seçme ya da haftalık tekrar. Çakışma uyarısı veriyor.
  - Tek dokunuşla "Yapıldı" ya da "Gelmedi" işaretleniyor. Gelmeyen öğrenci için "ücret al / ücretsiz say / telafi planla" seçenekleri çıkıyor.
  - Tekrarlayan derste "yalnız bu ders" ya da "bundan sonrakiler" düzenlemesi yapılabiliyor.
  - Ders notunda işlenen konu, ödev ve sonraki dersin planı tutuluyor.
  - Tek dokunuşla arama, SMS ve WhatsApp. Uygulamada reklam var.
- **TeacherHub / Öğretmen Pro** (bkz. 3.4).

**Sonuç:** Özellik listesi düzeyinde boş alan kalmamış. Fark sadelikte, yaşlı kullanıcıya uygun tasarımda, güvende ve YKS koçluğunda yaratılacak. Bu uygulamaların indirme sayıları çok düşük; demek ki dağıtım (öğretmenden öğretmene tavsiye, öğretmen WhatsApp grupları) en az ürünün kendisi kadar önemli. **Yerli rakipler için ayrı ve derin bir analiz öneriyoruz.**

---

## 5. Ortak modelleme kalıpları (geliştirici için)

### 5.1 Ders durumları

| Kaynak | Durumlar | Not |
|---|---|---|
| TutorBird / MMS | Kaydedilmedi, Geldi, Haber vererek gelmedi, Habersiz gelmedi, Öğretmen gelmedi (+/- telafi kredisi) ve telafi varyantları | Güçlü ama fazla seçenek; adlandırma kafa karıştırıyor |
| Teachworks | Planlandı, Katıldı, İptal, Kaçırıldı | Sade; özel adlar bu dört temel türe bağlanıyor |
| Tutor Ledger | Yapıldı, Öğrenci iptal, Öğretmen iptal, Gelmedi, Telafi | Türkiye gerçekliğine en yakın set |
| Hoca | Yapıldı, Gelmedi → ücret al / ücretsiz / telafi planla | Kararı durum anında soruyor |
| Lessonory | Tamamlandı, Gelmedi, İptal, Ertelendi | Devamsızlık son kullanma tarihli telafi kredisi üretiyor |

**Bizim için öneri (5 durum; varsayılanları öğretmenle konuşup netleştirmeli):**

| Durum | Ücret yazılır mı? | Telafi hakkı |
|---|---|---|
| Ders yapıldı | Evet | — |
| Öğrenci haber verip iptal etti | Hayır (varsayılan) | İsteğe bağlı +1 |
| Öğrenci gelmedi / son dakika iptal | Evet (varsayılan, değiştirilebilir) | Yok |
| Ben iptal ettim | Hayır | +1 |
| Telafi dersi yapıldı | Hayır (hak kullanılır) | −1 |

### 5.2 Ödeme modelleri

- **Ders başı:** TutorBird, Hoca, TutorTally, Tutor Ledger.
- **Aylık sabit:** TutorBird'ün "aylık" faturalaması, TutorTally'nin aylık paketi, Tutor Ledger.
- **Paket (ör. 4 ya da 8 ders):** Teachworks, TutorPal, Tutor Ledger, SessionFlow, TeacherHub.
- **Abonelik veya taksit:** Paperbell, Fons, Wise.
- **Fatura mı, cari hesap mı:** Büyük platformlar fatura üretiyor. Türkiye'de bireysel özel derste velinin resmi fatura beklentisi düşük (bu bir varsayım, doğrulanmalı). Bizim için "hesap özeti" yeterli olabilir. Bu bir mali tavsiye değildir.

---

## 6. Sentez

### 6.1 Benimsemeye değer 15 güçlü yön

1. **Öğrenci kartında "varsayılan ders" ve tek adımda haftalık tekrar.** *Görüldüğü yer:* TutorBird'ün "New Default Lesson" özelliği; Tutor Ledger'ın haftalık plandan 60 günlük ders üretmesi. *Neden:* 8 öğrencinin programı neredeyse sabit. Bir kez girilince haftalarca yeniden yazmak gerekmiyor. Yaşlı bir kullanıcı için tek seferlik kurulum, her hafta tekrar eden bir kazanç demek.

2. **"Yalnız bu ders / bundan sonraki tüm dersler" ayrımı ve geçmişe dokunmayan plan değişikliği.** *Görüldüğü yer:* Hoca, Tutor Ledger. *Neden:* Dönem ortasında saat değiştiğinde geçmiş kayıtlar ve borçlar bozulmamalı. En sık veri hatası buradan çıkıyor.

3. **Az sayıda, anlamlı ders durumu ve her durumun ücret kuralının baştan belli olması.** *Görüldüğü yer:* Teachworks'ün dört temel türü (özel adlar bu türlere bağlanıyor); TutorBird'ün durum bazında "ücretli/ücretsiz" kuralı. *Neden:* Öğretmen "bunu ücretlendirsem mi?" diye düşünmemeli; durumu seçince borç kendiliğinden doğru oluşmalı. Ama TutorBird'deki kadar çok seçenek olmamalı (bkz. tuzak 2).

4. **Telafi hakkı sayacı.** *Görüldüğü yer:* TutorBird/MMS'in süre bazlı ve son kullanma tarihli kredisi; Lessonory'nin süreli kredisi. *Neden:* "Kime telafi dersi borçluyum?" defterde en çok unutulan bilgi. Öğrenci kartında sade bir "Telafi hakkı: 1" rozeti yeterli.

5. **Her öğrenci için ücret modeli seçimi (ders başı, aylık sabit, paket) ve bunların karışık kullanılabilmesi.** *Görüldüğü yer:* TutorBird'ün faturalama türleri, Fons'un 4 modeli, TutorTally, Tutor Ledger. *Neden:* Bir öğrenci "ayda 4 ders, sabit ücret", bir diğeri ders başı ödeyebilir. Tek model dayatmak gerçek hayata uymuyor.

6. **Paket bakiyesi ve "paket bitiyor" uyarısı.** *Görüldüğü yer:* Teachworks'ün paket bakiyesi ve "kaçırılan ders paketten düşsün mü" ayarı; TutorPal'ın kalan kredisi; SessionFlow'un düşük bakiye uyarısı; Tutor Pro'nun yenileme hatırlatması. *Neden:* "4 dersin kaçı kaldı, parayı ne zaman istemeliyim?" sorusunu otomatik cevaplıyor. Para isteme anını utandırıcı olmaktan çıkarıyor.

7. **Yürüyen bakiye, "bu bakiye nasıl oluştu?" açıklaması ve renkli durum gösterimi.** *Görüldüğü yer:* TutorBird'ün kalem kalem işlem listesi; Tutor Ledger'ın açıklamalı bakiyesi ve kırmızı borçlu gösterimi; Hoca'nın borçlu/alacaklı/denk etiketi. *Neden:* Veliyle anlaşmazlıkta "şu tarihlerde 5 ders yapıldı, şu tarihte şu ödeme geldi" diyebilmek güven yaratıyor.

8. **Kısmi ödeme, avans ve devreden borç.** *Görüldüğü yer:* TutorTally, Tutor Ledger. *Neden:* Velilerin yarım ödemesi ya da önden ödemesi sık görülüyor. Sistem bunu kaldıramazsa öğretmen yeniden deftere döner.

9. **"Bugün" ana ekranı.** *Görüldüğü yer:* Tutor Ledger'ın Bugün ekranı (saat sırasıyla dersler, bekleyen ödemeler, biten paketler); Trakist'in ana ekrandaki ödeme modülü; Lesson Manager'ın "bu ay ne ödenecek" panosu. *Neden:* Teknolojiyle rahat olmayan bir kullanıcı uygulamayı açınca menülerde gezinmeden "şimdi ne yapmalıyım?" sorusunun cevabını tek ekranda görmeli.

10. **Tek dokunuşla yoklama.** *Görüldüğü yer:* Trakist'te kaydırma; Lesson Manager ve Hoca'da tek dokunuş. *Neden:* Ders biter bitmez kapıda üç saniyede kayıt girilebilmeli. Günde 2–3 ders için sürtünme sıfıra inmeli.

11. **Hazır WhatsApp/SMS mesaj şablonları; uygulama mesajı hazırlar, öğretmen görüp kendisi gönderir.** *Görüldüğü yer:* Tutor Ledger, TeacherHub, Hoca, Lessonory'nin taslakları; MMS'in fatura öncesi kontrol e-postası. *Neden:* Veli iletişimi zaten WhatsApp'ta. Doğru tutarla yazılmış kibar bir hazır metin zaman kazandırıyor. "Gönder" düğmesi öğretmende kaldığı için yanlışlıkla mesaj gitmiyor.

12. **Veliye uygulama kurdurmadan paylaşım: hesapsız link ya da hazır özet.** *Görüldüğü yer:* TutorPal'ın korumalı, hesapsız veli linkleri; Wise'ın ilerleme raporu paylaşımı. *Neden:* 8 velinin hiçbirine uygulama yükletmek gerçekçi değil. Ay sonunda "Bu ay 4 ders yapıldı, 1 telafi hakkı var, borç 0 TL" mesajı yeterli. Link üzerinden onay alma ileride eklenebilir, ama bunun için sunucu gerekir.

13. **Hesapsız, internetsiz çalışan, veriyi cihazda tutan yapı; otomatik yedek, çöp kutusu ve demo veriyle deneme.** *Görüldüğü yer:* TutorTally (hesap yok, iCloud yedeği); Tutor Ledger (çevrimdışı çalışma, çöp kutusu, güncelleme öncesi yedek, bütünlük kontrolü); TeacherHub (demo veri); Fons'un "Kurulum Modu". *Neden:* Şifre ve e-posta doğrulaması gibi engeller yaşlı kullanıcıyı ilk gün kaybettiriyor. Yanlışlıkla silineni geri alabilmek güveni artırıyor.

14. **Tarih aralığında toplu iptal veya erteleme ve çakışma uyarısı.** *Görüldüğü yer:* Trakist'in "aralıktakileri iptal et" özelliği; Hoca ve SessionFlow'un çakışma uyarıları. Karşı örnek: MMS'te çok sayıda dersi yeniden planlamanın zahmetli olduğu şikâyeti. *Neden:* Bayramlar, yarıyıl tatili, okulun sınav haftası ya da öğretmenin hastalığı gibi durumlarda 8 dersi tek tek iptal etmek yerine tek işlem yetmeli.

15. **Ders notu ve koçluk için görev/ilerleme takibi.** *Görüldüğü yer:* Hoca'nın ders notu (işlenen konu, ödev, sonraki plan); Practice Better'ın programları, görevleri ve danışan günlükleri; Paperbell'in koçluk paketi ve kalan seans göstergesi. *Neden:* Hem özel dersin sürekliliği ("geçen hafta nerede kalmıştık?") hem YKS koçluğunun özü (haftalık hedef, çözülen soru, deneme sonucu) aynı öğrenci kartında birleşiyor.

### 6.2 Kaçınılması gereken 10 tuzak

1. **Kurumsal karmaşıklık ve özellik yükü.** *Kanıt:* Teachworks, Classe365, Teach 'n Go ve Practice Better'ın yorumlarında öğrenme eğrisi, bunaltıcılık ve hantal gezinme şikâyetleri; MMS'ten "çok karmaşık" diye Fons'a geçen kullanıcı. Çok öğretmen, şube, bordro, CRM ve oda planlama gibi kavramlar tek başına çalışan bir öğretmene yük oluyor. *Önlem:* Ürün tek öğretmen varsayımıyla kurulmalı; şube, öğretmen ya da maaş kavramı hiç olmamalı.

2. **Kafa karıştırıcı terimler ve çok sayıda durum.** *Kanıt:* TutorBird'ün telafi seçeneklerinin adları ve bazılarının beklenmedik biçimde maaşa yansıması; Tutor Pro'nun "CRM / analitik / kâr" dili. *Önlem:* Günlük Türkçe kullanılmalı ("Ders yapıldı", "Gelmedi", "Ben iptal ettim") ve en fazla 5 durum olmalı.

3. **Ayar cehennemi.** *Kanıt:* Kategori bazında telafi açma, fatura periyotları, gecikme ücreti otomasyonu, iptal pencereleri, Teachworks'ün karmaşık faturalamada uzun süren kurulumu. *Önlem:* Makul varsayılanlar kullanılmalı. Ayarlar tek ekranda olmalı ve "gelişmiş ayarlar" bölümü bulunmamalı.

4. **Abonelik duvarı, dövizli fiyat, ders başı platform ücreti, komisyon ve reklam.** *Kanıt:*
   - Büyük platformlar ayda 17–100 USD/EUR arası.
   - Teachworks ve Wise ders başına ücret aldığı için aylık tutar önceden bilinemiyor.
   - Fons kart ödemelerinden komisyon kesiyor.
   - Küçük uygulamalarda temel özellikler ücretli: 2–5 öğrenciden fazlası, PDF çıktısı.
   - Tutor Ledger, Hoca ve Lesson Manager reklam gösteriyor.

   *Önlem:* Temel özellikler ücretsiz ve sınırsız olmalı. Özellikle veri girerken asla reklam gösterilmemeli.

5. **Zayıf ya da hiç olmayan mobil deneyim, küçük ve yoğun arayüz.** *Kanıt:*
   - TutorBird, MMS ve Teachworks'te native uygulama yok; yorumlarda en sık dile getirilen eksik bu.
   - Teach 'n Go'nun Android uygulaması web sayfasını saran bir kabuk.
   - Practice Better'ın mobil uygulaması 2,9 puanda, web ürünü 4,7'de.
   - MMS'in gün görünümü kafa karıştırıyor.

   *Önlem:* Mobil-önce ve tek elle kullanım. Büyük dokunma alanları, büyük yazı ve ekran başına tek iş.

6. **Giriş/hesap sorunları ve erişim kaybı.** *Kanıt:* Practice Better uygulamasında giriş kodu sorunu; TutorBird'de ödeme yöntemini değiştirince erişimini kaybeden kullanıcı; TutorPal'da Google ile giriş zorunluluğu; Paperbell danışanlarının her girişte e-postaya gelen kodu kullanmak zorunda olması. *Önlem:* Kullanıcı hesapsız başlamalı. Senkron ileride isteğe bağlı olarak eklenmeli.

7. **Senkron hataları, otomatik işlemlerin yanlış çalışması ve veri kaybı korkusu.** *Kanıt:* MMS'te ara sıra hata, yavaşlama ve otomatik fatura sorunları; Fons'ta takvim senkronunun kesilmesi; Wise'ta sınıf kodu ve yoklama indirme sorunları. *PWA'ya özel teknik not:* iOS Safari, ana ekrana eklenmemiş sitelerin verisini bir süre kullanılmazsa silebiliyor. *Önlem:*
   - Uygulamayı ana ekrana ekletmek.
   - Tarayıcıdan kalıcı depolama izni istemek (`navigator.storage.persist`).
   - Haftalık "yedeği WhatsApp'a ya da Drive'a gönder" hatırlatması.
   - Her işlemde geri alma imkânı.

8. **Velilere hesap açtırma veya uygulama yükletme zorunluluğu.** *Kanıt:* Paperbell portalının sezgisel bulunmaması; TutorBird'de veli uygulaması olmadığı için portalın az kullanılması; Wise'ta öğrencilerin sınıf koduyla katılamaması. *Önlem:* Veli tarafı yalnızca WhatsApp mesajından oluşmalı.

9. **Yalnızca İngilizce arayüz, yarım yerelleştirme ve yabancı varsayımlar.** *Kanıt:* Büyük platformların neredeyse hepsi İngilizce (Teach 'n Go hariç); Lesson Manager'da İngilizce olmayan karakterlerin bozuk çıktığı şikâyeti; ABD'ye özgü kart/ACH/Venmo varsayımları. Bilinen kısıtlar: Stripe Türkiye'de işletme hesabı açmayı desteklemiyor, PayPal 2016'dan beri Türkiye'de faaliyet göstermiyor (bu iki bilgi genel bilgidir, yayın öncesi doğrulanmalı). *Önlem:* Türkçe-önce kurgu: TL, nakit/IBAN/EFT, Türk tarih biçimi, haftanın Pazartesi başlaması.

10. **Kontrolsüz otomatik gönderimler.** *Kanıt:* Otomatik fatura, hatırlatma ve gecikme ücreti özellikleri. MMS fatura öncesine bir gözden geçirme e-postası eklemek zorunda kalmış; Fons "Kurulum Modu"nu tam da bu nedenle sunuyor. Velilere istemeden mesaj gitmesi, yaşlı bir kullanıcı için büyük bir güven kaybı olur. *Önlem:* Hiçbir şey kendiliğinden veliye gitmemeli. Her mesaj önce önizlenmeli ve öğretmenin onayıyla gönderilmeli.

### 6.3 Boşluklar: hiçbir uygulamanın iyi doldurmadığı ve bizim sahiplenebileceğimiz alanlar

1. **Türkçe-önce, Türkiye gerçekliğine göre kurulmuş bir ürün.** TL, nakit/IBAN/EFT, "ay sonu hesap" alışkanlığı, resmi tatiller ve bayramlar (Ramazan ve Kurban Bayramı'nın her yıl kayması), MEB dönemleri ve yarıyıl tatili. Yabancı ürünlerin hiçbiri bunu yapmıyor (Teach 'n Go yalnızca arayüzünü çeviriyor). Yerli olanlar ise çok yeni ve çok küçük.

2. **WhatsApp üzerinden yürüyen veli iletişimi.** Yabancı ürünlerin çoğu e-posta, SMS ve portal üzerinden çalışıyor. Wise WhatsApp Business'a bağlanıyor ama bu işletme ölçeğinde bir çözüm; Teach 'n Go'da WhatsApp hâlâ "yakında". Bizim için yeterli olan şu: `wa.me` linkiyle hazır mesaj açmak. Bu mesajlar ders hatırlatma, iptal ve telafi bildirimi, ay sonu hesap özeti ve deneme sonucu olabilir. **Hazır, kısa ve kibar bir aylık veli raporunu WhatsApp'a uygun biçimde üreten bir ürün yok.**

3. **Basit ve yerel ödeme modeli.** "Ayda 4 ders / sabit aylık ücret" ve "4 veya 8 derslik paket" modelleri; kalan ders sayısı; telafinin aynı ayda mı kalacağı yoksa sonraki aya mı devredeceği kuralı; "ayda 4 ders ama bu ay 5 hafta var" ve "bayram haftası" gibi Türkiye'ye özgü durumlar. Yabancı ürünler ya fatura ve kart odaklı ya da tek bir modele kilitli.

4. **YKS koçluğu: deneme sınavı net takibi.** Hiçbir uluslararası ürün bunu yapmıyor. Wise'ta çoktan seçmeli sınav, Practice Better'da günlük var, ama ikisinde de sınav neti yok. Gerekenler:
   - TYT ve AYT deneme kaydı; ders bazında doğru, yanlış ve boş sayısı.
   - Netin otomatik hesaplanması (net = doğru − yanlış/4).
   - Hedef net ve hedef bölüm; zaman içindeki değişimi gösteren basit bir grafik.
   - Zayıf konular ve haftalık soru/görev hedefi.
   - Veliye gidecek kısa bir özet.

5. **Ders ve koçluk aynı yerde.** Özel ders uygulamaları koçluğu, koçluk uygulamaları da (Paperbell, Practice Better) özel dersi bilmiyor. Bizim öğretmenimizin bazı öğrencilerinde ikisi birden var: ders ücreti + aylık koçluk ücreti, ders notu + deneme takibi. Bunlar tek öğrenci kartında birleşmeli.

6. **Gerçekten hesapsız, internetsiz çalışan bir web uygulaması (PWA).** Hesapsız çalışan ürünler native (TutorTally iOS'ta, Tutor Ledger Android'de). Web tabanlı ürünlerin hepsi hesap ve internet istiyor; MMS 2014'ten beri yalnızca "ana ekrana kısayol ekleyin" diyor. Kurulum gerektirmeyen, bir linkle açılan, ana ekrana eklenen ve internet yokken de çalışan bir PWA boş bir alan.

7. **Yaşlı ve teknolojiye uzak kullanıcı için tasarım.** Hiçbir rakip bu kitleyi hedeflemiyor. Bizim farkımız şunlar olabilir:
   - Büyük yazı ve yüksek kontrast, az sayıda ekran.
   - Her işlemde "geri al" ve anlaşılır onay pencereleri.
   - İlk açılışta "öğrencilerini birlikte girelim" diye yol gösteren bir sihirbaz.
   - Yardım isterken çocuğuna ya da bir öğrencisine ekran görüntüsünü kolayca gönderebilmesi.
   - Teacher Aide Pro'nun yaptığı gibi kısa yardım videoları ve "insan" desteği.

8. **Türk takvimine uygun toplu işlemler ve sade bir gelir görünümü.** Bayram, resmi tatil ve yarıyıl tatilini önceden gösterip "bu haftanın derslerini ertele/iptal et" işlemini tek seferde yapmak. "Bu ay ne kazandım, kim ne kadar borçlu?" sorusunu fatura ve vergi karmaşasına girmeden göstermek. (Vergi/fatura entegrasyonu kapsam dışı; bu konuda mali tavsiye verilmiyor.)

---

## 7. Ürüne yansıtma: ilk öneriler (kısa)

- **Ana ekran "Bugün" olmalı.** En fazla 4 sekme yeterli: **Bugün · Öğrenciler · Program · Para**. Koçluk ayrı bir sekme değil, öğrenci kartının içinde bir bölüm olmalı.
- **İlk kurulum yaklaşık 5 dakika sürmeli.** Öğrenci adı, veli telefonu, haftalık gün ve saat, ücret modeli (ders başı / aylık / paket). Hesap açma ve e-posta istenmemeli. İstenirse demo veriyle deneme sunulmalı.
- **Ders kartında 3 büyük düğme olmalı:** "Yapıldı", "Gelmedi", "İptal". İptal seçilince "Kim iptal etti?" sorusu gelmeli ve ardından otomatik telafi/ücret kuralı uygulanmalı.
- **Para ekranı:** Borçlular kırmızı listede görünmeli. "Ödeme al" tek ekrandan yapılmalı (tutar, yöntem: nakit/havale). "WhatsApp'tan hatırlat" düğmesi mesajı önizlemeyle açmalı.
- **Koçluk:** Deneme kaydı ders bazında D/Y/B girilerek yapılmalı ve net otomatik hesaplanmalı. Haftalık hedef olmalı ve tek dokunuşla "veliye özet gönder" yapılabilmeli.
- **Güven:** Çöp kutusu, geri al, haftalık yedek hatırlatması ve kalıcı depolama izni.

---

## Kaynaklar

**TutorBird**
- https://www.tutorbird.com/pricing/
- https://www.tutorbird.com/?p=65027 (Getting Started Guide)
- https://gettingstarted.tutorbird.com/calendar/
- https://tutorbird.com/?p=5213 (Student Portal)
- https://www.tutorbird.com/tbvsss/
- https://www.trustpilot.com/review/tutorbird.com
- https://www.capterra.com/p/181623/TutorBird/reviews/ (arama özetleri üzerinden)
- https://www.getapp.com/education-childcare-software/a/tutorbird/reviews/ (arama özetleri üzerinden)

**My Music Staff**
- https://www.mymusicstaff.com/pricing/
- https://www.mymusicstaff.com/?p=4718 (ana ekrana ekleme)
- https://www.mymusicstaff.com/?p=16589 (otomatik faturalama)
- https://www.capterra.com/p/148451/My-Music-Staff/ (arama özetleri üzerinden)
- https://softwareadvice.com/lms/my-music-staff-profile/reviews (arama özetleri üzerinden)

**Teachworks**
- https://teachworks.com/pricing
- https://teachworks.com/
- https://intercom.help/teachworks-e2d272c6e669/en/articles/11472096-lesson-statuses
- https://intercom.help/teachworks-e2d272c6e669/en/articles/15657071-package-billing-method
- https://intercom.help/teachworks-e2d272c6e669/en/articles/14488890-custom-lesson-statuses-add-on
- https://teachworks.com/tutorials/completing-lessons
- https://www.capterra.com/p/233485/Teachworks/reviews/ ve https://www.g2.com/products/teachworks/reviews (arama özetleri üzerinden)

**Teach 'n Go**
- https://www.teachngo.com/pricing
- https://www.teachngo.com/features
- https://apps.apple.com/us/app/teach-n-go/id1501986000
- https://play.google.com/store/apps/details?id=io.gonative.android.ezqoya
- https://www.capterra.com/p/149259/Teach-n-Go/reviews/ (arama özetleri üzerinden)

**Fons / MakeMusic Studio**
- https://www.studio.makemusic.com/
- https://www.studio.makemusic.com/pricing
- https://www.studio.makemusic.com/?p=49596 (Fons Is Now MakeMusic Studio)
- https://www.makemusic.com/?p=39241 (satın alma duyurusu)
- https://www.trustpilot.com/review/fons.com
- https://www.capterra.com/p/171305/Fons/ (arama özetleri üzerinden)

**Wise**
- https://www.wise.live/pricing
- https://www.wise.live/in/
- https://play.google.com/store/apps/details?id=com.wise.app
- https://apps.apple.com/us/app/wise-teach-online/id1525875644
- https://www.capterra.com/p/264506/Wise/ (arama özetleri üzerinden)

**Classe365**
- https://www.classe365.com/pricing
- https://capterra.com/p/135075/Classe365/reviews/ (arama özetleri üzerinden)

**TutorCruncher**
- https://tutorcruncher.com/pricing/
- https://www.softwareadvice.com/tutoring/tutorcruncher-profile/ (arama özetleri üzerinden)

**Paperbell**
- https://paperbell.com/pricing
- https://paperbell.com/support/knowledge-base/packages
- https://paperbell.com/support/knowledge-base/payment-plans/
- https://paperbell.com/support/knowledge-base/the-clients-guide-to-paperbell/
- https://www.capterra.com/p/206052/Paperbell/reviews/ ve https://www.g2.com/products/Paperbell/reviews (arama özetleri üzerinden)

**Practice Better**
- https://practicebetter.io/pricing
- https://help.practicebetter.io/hc/en-us/articles/115002329552-Working-with-Packages-in-Practice-Better
- https://play.google.com/store/apps/details?id=io.practicebetter.mobile
- https://www.carepatron.com/comparison/practice-better-review/
- https://capterra.com/p/159263/Better/reviews/ (arama özetleri üzerinden)

**Basit mobil uygulamalar**
- Trakist: https://apps.apple.com/us/app/trakist-for-tutors-coaches/id1462579786
- TutorTally: https://apps.apple.com/us/app/id6756996116
- Tutor Pro (7Coach): https://play.google.com/store/apps/details?id=com.sevencoach.teacher ve https://apps.apple.com/us/app/-/id6470533610
- TeacherHub: https://apps.apple.com/app/id6744278931 ve https://play.google.com/store/apps/details?id=com.bugra.teacherHub
- TutorPal: https://play.google.com/store/apps/details?id=com.tutorpal.bsl
- SessionFlow / TutorTrack: https://apps.apple.com/mx/app/tutortrack/id6751904352
- Lessonory: https://apps.apple.com/us/app/id6770002012
- Lesson Manager: https://apps.apple.com/us/app/lesson-manager/id1529588362 ve https://play.google.com/store/apps/details?id=com.dodamandcompany.lessonfeemanager
- Teacher Aide Pro: https://play.google.com/store/apps/details?id=com.apps.ips.teacheraidepro3
- Lesson Tracker Pro (sürücü kursu; ad doğrulaması için): https://play.google.com/store/apps/details?id=com.lessontrackerpro.lesson_tracker_pro
- IAmTutor: https://apps.apple.com/ke/app/iamtutor/id1569638746

**Türk geliştiricili benzer uygulamalar**
- Tutor Ledger: https://play.google.com/store/apps/details?id=tr.com.acilyazilim.ozeldersdefteri
- Hoca: https://play.google.com/store/apps/details?id=com.aliyslbs.hoca

**Google Play arama sayfaları (kategori taraması)**
- https://play.google.com/store/search?q=tutor%20lesson%20tracker&c=apps
- https://play.google.com/store/search?q=private%20lessons%20manager&c=apps
- https://play.google.com/store/search?q=student%20attendance%20and%20payment%20tracker&c=apps
- https://play.google.com/store/search?q=lesson%20payments%20tracker&c=apps
- https://play.google.com/store/search?q=tutoring%20app%20for%20teachers&c=apps
