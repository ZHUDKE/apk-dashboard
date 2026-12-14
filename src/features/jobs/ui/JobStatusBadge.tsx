import type { JobStatus } from '@/shared/types/domain';
import { Badge, type BadgeTone } from '@/shared/ui';

const TONES: Record<JobStatus, BadgeTone> = {
  queued: 'neutral',
  processing: 'info',
  done: 'success',
  failed: 'danger',
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <Badge tone={TONES[status]}>{status}</Badge>;
}
