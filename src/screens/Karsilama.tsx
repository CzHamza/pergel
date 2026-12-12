import { useState } from 'react';
import { CalendarCheck, HandCoins, MessageCircle, Target } from 'lucide-react';
import { MetinAlani } from '../components/Alanlar';
import { AnaEkranaEkle } from '../components/AnaEkranaEkle';
import { islemler } from '../store/depo';
import { ornekVeri } from '../store/ornekVeri';
import { bugun } from '../lib/tarih';
import { git } from '../lib/rota';
import { kuruluMu, telefonMu } from '../lib/kurulum';
import { UYGULAMA_ADI } from '../lib/uygulama';

/** İlk açılış: tek ekran, tek ana düğme */
export function Karsilama() {
  const [ad, setAd] = useState('');
  const kurulmamis = telefonMu() && !kuruluMu();

  const basla = () => {
    islemler.ayarlariGuncelle({ ogretmenAdi: ad.trim(), ilkKurulumTamam: true }, 'Hoş geldiniz', true);
    git('/ogrenci-ekle', { degistir: true });
  };

  return (
    <main className="sayfa sayfa--sekmesiz" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="baslik--defter" style={{ margin: '0 -1.125rem', padding: '2.5rem 1.125rem 1.5rem' }}>
        <h1 style={{ fontSize: '2.25rem' }}>{UYGULAMA_ADI}</h1>
        <p className="baslik__alt" style={{ fontWeight: 700 }}>Öğrencileriniz, dersleriniz ve ödemeleriniz tek yerde</p>
      </div>

      <ul style={{ listStyle: 'none', padding: 0, margin: '1.5rem 0 0', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {[
          { S: CalendarCheck, m: 'Ders saatlerini bir kere girersiniz; her hafta kendiliğinden tekrar eder.' },
          { S: HandCoins, m: 'Kimin ne kadar ödediğini ve kimin borcu olduğunu ben hesaplarım.' },
          { S: MessageCircle, m: 'Velilere WhatsApp mesajları hazır yazılı gelir; siz sadece gönderirsiniz.' },
          { S: Target, m: 'Koçluk öğrencilerinin deneme netlerini ve hedeflerini takip edersiniz.' },
        ].map(({ S, m }) => (
          <li key={m} style={{ display: 'flex', gap: '0.875rem', alignItems: 'flex-start' }}>
            <S aria-hidden size={30} color="var(--mavi)" style={{ flexShrink: 0 }} />
            <span>{m}</span>
          </li>
        ))}
      </ul>

      {kurulmamis && (
        <section className="bolum">
          <h2 style={{ marginBottom: '0.5rem' }}>Önce ana ekrana ekleyelim</h2>
          <p style={{ marginBottom: '0.75rem' }}>Böylece uygulamayı her seferinde tek dokunuşla açarsınız ve bilgileriniz güvende kalır.</p>
          <AnaEkranaEkle kisa />
        </section>
      )}

      <div className="form">
        <MetinAlani etiket="Adınız" ipucu="Velilere giden mesajların altına yazılır. Ör. Hatice Öğretmen" deger={ad} onDegis={setAd} otomatikTamamlama="name" />
        <button type="button" className="dugme dugme--ana dugme--tam" style={{ minHeight: '4rem', fontSize: '1.25rem' }} onClick={basla}>
          Başlayalım: ilk öğrencimi ekle
        </button>
        <button
          type="button"
          className="dugme dugme--sade dugme--tam"
          onClick={() => {
            const o = ornekVeri(bugun());
            islemler.tumVeriyiDegistir({ ...o, ayarlar: { ...o.ayarlar, ogretmenAdi: ad.trim() } }, 'Örnek bilgiler yüklendi');
            git('/bugun', { degistir: true });
          }}
        >
          Önce örneklerle denemek istiyorum
        </button>
      </div>
    </main>
  );
}
