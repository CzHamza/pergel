import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { HataSiniri } from './components/HataSiniri';
import { ANDROID, yerel } from './lib/yerel';

// Not: StrictMode kullanılmıyor; pencerelerin "geri tuşu" geçmiş kayıtları çift çalışan efektlerle bozuluyor.
createRoot(document.getElementById('root')!).render(
  <HataSiniri>
    <App />
  </HataSiniri>,
);

if (ANDROID) {
  yerel()
    .then((y) => y.baslat())
    .catch((e) => console.error('Android bölümü başlatılamadı', e));
}
