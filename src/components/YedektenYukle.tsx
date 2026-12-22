import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { dosyaOku } from '../lib/paylas';
import { yedektenYukle } from '../lib/yedek';

/** Yedek dosyasını seçtirip geri yükleyen düğme */
export function YedektenYukle() {
  const dosyaRef = useRef<HTMLInputElement>(null);
  const [hata, setHata] = useState<string | null>(null);

  const yukle = async (dosya: File) => {
    setHata(null);
    // Okunamayan dosya boş sayılır; açıklamayı yedektenYukle verir
    setHata(await yedektenYukle(await dosyaOku(dosya).catch(() => '')));
  };

  return (
    <>
      <button type="button" className="dugme dugme--ikincil dugme--tam" onClick={() => dosyaRef.current?.click()}>
        <Upload aria-hidden /> Yedekten geri yükle
      </button>
      <input
        ref={dosyaRef}
        type="file"
        accept=".txt,.json,text/plain,application/json"
        className="gizli"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void yukle(f);
          e.target.value = '';
        }}
      />
      {hata && <p className="alan__hata" role="alert">{hata}</p>}
    </>
  );
}
