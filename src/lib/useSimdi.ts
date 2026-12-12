import { useEffect, useState } from 'react';

/** Şu anki zaman; her dakika ve uygulamaya geri dönüldüğünde güncellenir */
export function useSimdi(): Date {
  const [simdi, setSimdi] = useState(() => new Date());
  useEffect(() => {
    const guncelle = () => setSimdi(new Date());
    const z = window.setInterval(guncelle, 60_000);
    document.addEventListener('visibilitychange', guncelle);
    window.addEventListener('focus', guncelle);
    return () => {
      window.clearInterval(z);
      document.removeEventListener('visibilitychange', guncelle);
      window.removeEventListener('focus', guncelle);
    };
  }, []);
  return simdi;
}
