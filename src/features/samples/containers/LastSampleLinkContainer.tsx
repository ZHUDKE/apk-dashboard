import { Link } from 'react-router';
import { useAppSelector } from '@/shared/hooks';
import { shortHash } from '@/shared/lib/format';
import { selectSelectedSample } from '../model/selectionSlice';

/** Small sidebar shortcut back to the last opened sample. */
export function LastSampleLinkContainer({ className }: { className?: string }) {
  const sha256 = useAppSelector(selectSelectedSample);
  if (!sha256) return null;
  return (
    <div className={className}>
      Last sample: <Link to={`/samples/${sha256}`}>{shortHash(sha256, 6, 4)}</Link>
    </div>
  );
}
