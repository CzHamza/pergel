import { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { iphoneMu, kur, kurulabilirMi, kurulumDinle, kuruluMu } from '../lib/kurulum';
import { UYGULAMA_ADI } from '../lib/uygulama';

/** Uygulamayı telefonun ana ekranına ekleme düğmesi ya da adım adım anlatım */
export function AnaEkranaEkle({ kisa = false }: { kisa?: boolean }) {
  const [, yenile] = useState(0);
  useEffect(() => kurulumDinle(() => yenile((x) => x + 1)), []);

  if (kuruluMu()) {
    return kisa ? null : <p className="ipucu">Uygulama ana ekranınızda kurulu. Ana ekrandaki "{UYGULAMA_ADI}" simgesinden açabilirsiniz.</p>;
  }

  if (kurulabilirMi()) {
    return (
      <button type="button" className="dugme dugme--ana dugme--tam" onClick={() => kur()}>
        <Download aria-hidden /> Ana ekrana ekle
      </button>
    );
  }

  return (
    <div className="kutu">
      <p style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontWeight: 700, marginBottom: '0.5rem' }}>
        <Smartphone aria-hidden /> Ana ekrana eklemek için:
      </p>
      {iphoneMu() ? (
        <ol style={{ margin: 0, paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          <li>Safari'nin altındaki <strong>Paylaş</strong> simgesine (yukarı ok olan kare) ya da <strong>•••</strong> düğmesine dokunun.</li>
          <li>Açılan listede <strong>Ana Ekrana Ekle</strong> yazısına dokunun.</li>
          <li>"Web Uygulaması Olarak Aç" seçeneği varsa açık kalsın.</li>
          <li>Sağ üstteki <strong>Ekle</strong> yazısına dokunun.</li>
        </ol>
      ) : (
        <ol style={{ margin: 0, paddingLeft: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          <li>Chrome'un sağ üstündeki <strong>üç noktaya (⋮)</strong> dokunun.</li>
          <li><strong>Ana ekrana ekle</strong> ya da <strong>Uygulamayı yükle</strong> yazısına dokunun.</li>
          <li>Çıkan pencerede <strong>Yükle</strong> ya da <strong>Ekle</strong> düğmesine dokunun.</li>
        </ol>
      )}
      {iphoneMu() && !kisa && (
        <p className="ipucu" style={{ marginTop: '0.5rem' }}>
          Önemli: iPhone'da ana ekrana eklenen uygulama, Safari'den ayrı saklama alanı kullanır. Bilgilerinizi ana ekrandaki simgeden açtığınız uygulamaya girin.
        </p>
      )}
    </div>
  );
}
