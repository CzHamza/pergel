import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './App';
import { HataSiniri } from './components/HataSiniri';

// Not: StrictMode kullanılmıyor; pencerelerin "geri tuşu" geçmiş kayıtları çift çalışan efektlerle bozuluyor.
createRoot(document.getElementById('root')!).render(
  <HataSiniri>
    <App />
  </HataSiniri>,
);
