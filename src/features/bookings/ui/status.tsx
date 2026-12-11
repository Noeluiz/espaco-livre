import { Badge } from '@/components/ui/feedback';
import { statusLabels, type BookingStatus } from '../schema';

const tones = {
  pending: 'warning',
  confirmed: 'success',
  rejected: 'danger',
  cancelled: 'neutral',
  completed: 'info',
} as const;

export function BookingBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge tone={tones[status]} dot>
      {statusLabels[status]}
    </Badge>
  );
}
