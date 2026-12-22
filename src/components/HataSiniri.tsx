import { Component, type ReactNode } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { DEPO_ANAHTARI } from '../store/depo';
import { dosyaIndir } from '../lib/paylas';
import { ANDROID } from '../lib/yerel';
import { bugun } from '../lib/tarih';
import { YEDEK_DOSYA_ONEKI } from '../lib/uygulama';

/** Beklenmeyen bir hatada boş sayfa yerine sakin bir açıklama ve çıkış yolu gösterir */
export class HataSiniri extends Component<{ children: ReactNode }, { hata: boolean }> {
  state = { hata: false };

  static getDerivedStateFromError() {
    return { hata: true };
  }

  componentDidCatch(e: unknown) {
    console.error('Ekran çizilemedi', e);
  }

  render() {
    if (!this.state.hata) return this.props.children;
    const veri = localStorage.getItem(DEPO_ANAHTARI);
    return (
      <main className="uygulama" style={{ padding: '2rem 1.125rem' }}>
        <h1>Bir sorun oluştu</h1>
        <p style={{ margin: '1rem 0 1.5rem' }}>Bu sayfa açılamadı. Bilgileriniz telefonda duruyor, silinmedi. Uygulamayı yeniden açmayı deneyin.</p>
        <div className="dugme-yigini">
          <button
            type="button"
            className="dugme dugme--ana dugme--tam"
            onClick={() => {
              location.hash = '#/bugun';
              location.reload();
            }}
          >
            <RotateCcw aria-hidden /> Yeniden aç
          </button>
          {veri && (
            <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => dosyaIndir(`${YEDEK_DOSYA_ONEKI}-${bugun()}.txt`, veri, 'text/plain')}>
              <Download aria-hidden /> {ANDROID ? 'Yedeğimi gönder' : 'Yedeğimi indir'}
            </button>
          )}
        </div>
      </main>
    );
  }
}
