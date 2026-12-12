import { CalendarClock, Check, Clock, Coffee, X } from 'lucide-react';
import type { DersOlayi } from '../domain/program';

/** Dersin durumunu yazı + simge + renk ile gösterir (renk tek başına bilgi taşımaz) */
export function DurumRozeti({ olay }: { olay: Pick<DersOlayi, 'durum' | 'otomatik' | 'kayit'> }) {
  switch (olay.durum) {
    case 'yapildi':
      return (
        <span className="rozet rozet--yesil">
          <Check aria-hidden /> {olay.otomatik ? 'Yapıldı sayıldı' : 'Yapıldı'}
        </span>
      );
    case 'ogrenci_iptal':
      return (
        <span className="rozet rozet--kirmizi">
          <X aria-hidden /> Öğrenci gelemedi{olay.kayit?.ucretli ? ' (ücretli)' : ''}
        </span>
      );
    case 'ogretmen_iptal':
      return (
        <span className="rozet rozet--kirmizi">
          <X aria-hidden /> İptal ettim
        </span>
      );
    case 'ertelendi':
      return (
        <span className="rozet rozet--turuncu">
          <CalendarClock aria-hidden /> Başka güne alındı
        </span>
      );
    case 'tatil':
      return (
        <span className="rozet rozet--mavi">
          <Coffee aria-hidden /> Tatil
        </span>
      );
    default:
      return (
        <span className="rozet rozet--gri">
          <Clock aria-hidden /> Bekliyor
        </span>
      );
  }
}
