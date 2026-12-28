import {
  Calendar,
  Camera,
  Heart,
  IdCard,
  Package,
  Sparkles,
  User,
  Video,
} from 'lucide-react';
import type { ServiceIconName } from '../types';

interface Props {
  name: ServiceIconName;
  className?: string;
}

export function ServiceIcon({ name, className = 'w-5 h-5' }: Props) {
  switch (name) {
    case 'heart':
      return <Heart className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'user':
      return <User className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'package':
      return <Package className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'calendar':
      return <Calendar className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'video':
      return <Video className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'idcard':
      return <IdCard className={className} strokeWidth={1.6} aria-hidden="true" />;
    case 'camera':
    default:
      return <Camera className={className} strokeWidth={1.6} aria-hidden="true" />;
  }
}
