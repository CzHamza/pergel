/**
 * Android uygulamasına özel kısma tek giriş kapısı. Web sürümünde (GitHub Pages) bu kod hiç
 * paketlenmez: koşul derleme sırasında "yanlış" olur ve lib/android.ts dışarıda kalır.
 */
export const ANDROID = import.meta.env.MODE === 'android';

export const yerel = () =>
  import.meta.env.MODE === 'android' ? import('./android') : Promise.reject(new Error('Yalnızca Android uygulamasında'));
