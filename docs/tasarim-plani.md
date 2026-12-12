# Pergel: Tasarım Planı

> Uygulamanın ilk adı "Ders Defterim" idi; bu plan o adla yazıldı. "Kareli defter" görsel kimliği aynen geçerli.

## Konu, kullanıcı, ana iş

- **Konu:** Bir lise matematik öğretmeninin özel ders ve koçluk defteri.
- **Kullanıcı:** 51 yaşında, teknolojiyle arası iyi olmayan bir öğretmen. Çoğunlukla telefondan kullanacak.
  Bugün işlerini büyük olasılıkla kâğıt ajanda, kareli defter ve WhatsApp ile yürütüyor.
- **Ana iş:** "Bugün kimin dersi var, ders yapıldı mı, kim ne kadar ödedi?" sorusunu tek bakışta cevaplamak.

## Tasarım fikri: kareli defter + kırmızı kalem + fosforlu kalem

Öğretmenin zaten kullandığı nesnelerden geliyor, başka bir uygulamadan değil:

| Ad | Hex | Görev |
|---|---|---|
| Kâğıt | `#FBFCFE` | Sayfa zemini |
| Kare çizgisi | `#DCE5F1` | "Bugün" başlığındaki kareli defter dokusu, ayırıcılar |
| Mürekkep | `#16233F` | Bütün metinler (kâğıt üzerinde kontrast ≈ 15:1) |
| Mavi tükenmez | `#2446A6` | Ana butonlar, seçili sekme, bağlantılar |
| Kırmızı kalem | `#B3261E` | Yalnızca borç, iptal ve silme (öğretmen kırmızıyı "dikkat" olarak okur) |
| Yeşil tik | `#1C7A36` | Yalnızca "yapıldı" ve "ödendi" |
| Fosforlu kalem | `#FFE066` | Yalnızca "şimdi / sıradaki ders" vurgusu |

Renk asla tek başına bilgi taşımaz: her renkli durumun yanında kelime ve simge vardır ("✓ Yapıldı", "Borç: 2.000 ₺").

## Yazı

- **Atkinson Hyperlegible Next** — Braille Institute'un az gören okurlar için tasarladığı aile. 1/l/I ve 0/O ayrımı net;
  para ve saat okuyan bir matematik öğretmeni için doğru seçim. Türkçe karakterlerin tamamı var. Uygulamayla birlikte gelir (internetsiz çalışır).
- Tek aile; hiyerarşi boyut ve kalınlıkla kurulur.
- Ölçek (yazı boyutu "Normal" iken): gövde 19px / satır aralığı 1.5, küçük 16px, başlık 24px, sayfa başlığı 30px, büyük saat 32px.
- "Yazı boyutu" ayarı tüm ölçeği %100 / %115 / %130 büyütür.

## Yerleşim

```
┌──────────────────────────────┐
│ Bugün            [? Yardım]  │  ← sayfa başlığı + o sayfaya özel yardım
│ 12 Aralık Cumartesi          │
│░░ kareli defter dokusu ░░░░░░│
├──────────────────────────────┤
│ 17:00  Ayşe Yılmaz      1,5 s│  ← fosforlu: sıradaki ders
│ [✓ Yapıldı] [✗ Yapılmadı]    │
│──────────────────────────────│  ← defter satır çizgisi, kart değil
│ 19:00  Mehmet Kaya      1 s  │
│ [✓ Yapıldı] [✗ Yapılmadı]    │
├──────────────────────────────┤
│ Bekleyen ödeme: 3 öğrenci    │
├──────────────────────────────┤
│ Bugün Hafta Öğrenci Ödeme Koç│  ← alt sekmeler: simge + yazı, 5 adet
└──────────────────────────────┘
```

- Tek sütun, sola hizalı, en fazla 600px genişlik (tablet/bilgisayarda ortada durur).
- Liste öğeleri birbirinin aynısı yüzen kartlar değil; defter satırı gibi çizgilerle ayrılır.
- Dokunma alanları en az 56px yüksek; ana butonlar tam genişlik.

## İlkeler

1. **Her ekranın tek bir işi var.** Ekranlar sadece bir soruya cevap verir.
2. **Her buton yazılıdır.** Simge tek başına kullanılmaz; kaydırma, basılı tutma, gizli menü yoktur.
3. **Sadece istisnaları söyle.** Program bir kere girilir; geçen dersler "yapıldı" sayılır. Öğretmen yalnızca iptal/erteleme olunca dokunur.
4. **Hiçbir şey kaybolmaz.** Her işlemden sonra "Kaydedildi — Geri al"; silmeden önce açık soru; her gün otomatik iç yedek.
5. **Cesaret tek yerde:** "Bugün" ekranındaki kareli defter ve fosforlu kalem. Gerisi sakin ve disiplinli.

## Plan incelemesi (jenerik mi?)

- Krem zemin + terrakota vurgu yerine: soğuk beyaz kâğıt + mavi tükenmez. Öğretmenin gerçek araçlarından türedi.
- Yuvarlak köşeli aynı kartlar dizisi yerine: defter satırları. Kart yalnızca gerçekten ayrı bir şeyi (ör. özet) çerçeveler.
- BÜYÜK HARF etiketler, "→" ekli butonlar, nokta ile ayrılmış meta metinler kullanılmıyor.
- Hareket yalnızca kullanıcının işlemine cevap olarak var (tik atılınca kısa onay). `prefers-reduced-motion` saygı görür.
