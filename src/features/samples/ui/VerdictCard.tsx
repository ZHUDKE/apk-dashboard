import { formatDate, formatPercent, formatSizeKb } from '@/shared/lib/format';
import type { Sample } from '@/shared/types/domain';
import { Badge } from '@/shared/ui';
import styles from './samples.module.css';

export interface VerdictCardProps {
  sample: Sample;
  isLowConfidence: boolean;
  threshold: number;
}

export function VerdictCard({ sample, isLowConfidence, threshold }: VerdictCardProps) {
  const isMalware = sample.verdict === 'malware';
  return (
    <div className={styles.verdict}>
      <div className={`${styles.verdictMain} ${isMalware ? styles.verdictMalware : styles.verdictBenign}`}>
        <span className={styles.verdictLabel}>Verdict</span>
        <strong className={styles.verdictValue}>{isMalware ? 'Malware' : 'Benign'}</strong>
        <span>{isMalware ? `Family: ${sample.family ?? 'unknown'}` : 'No family'}</span>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Confidence</dt>
          <dd>
            {formatPercent(sample.confidence)}{' '}
            {isLowConfidence && (
              <Badge tone="warning" title={`Below the threshold of ${formatPercent(threshold, 0)} set in Settings`}>
                Low confidence
              </Badge>
            )}
          </dd>
        </div>
        <div>
          <dt>Package</dt>
          <dd>{sample.packageName}</dd>
        </div>
        <div>
          <dt>Source</dt>
          <dd>{sample.source}</dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>{formatSizeKb(sample.sizeKb)}</dd>
        </div>
        <div>
          <dt>First seen</dt>
          <dd>{formatDate(sample.firstSeen)}</dd>
        </div>
        <div className={styles.factWide}>
          <dt>SHA-256</dt>
          <dd className="mono">{sample.sha256}</dd>
        </div>
      </dl>
    </div>
  );
}
