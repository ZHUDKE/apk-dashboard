import { formatPercent } from '@/shared/lib/format';
import styles from './dashboard.module.css';

export interface StatCardsProps {
  total: number;
  malware: number;
  benign: number;
}

export function StatCards({ total, malware, benign }: StatCardsProps) {
  const share = total > 0 ? malware / total : 0;
  const cards = [
    { label: 'Total samples', value: String(total), tone: 'neutral' },
    { label: 'Malware', value: String(malware), tone: 'malware' },
    { label: 'Benign', value: String(benign), tone: 'benign' },
    { label: 'Malware share', value: formatPercent(share), tone: 'neutral' },
  ] as const;

  return (
    <div className={styles.statGrid}>
      {cards.map((card) => (
        <div key={card.label} className={`${styles.statCard} ${styles[`stat_${card.tone}`]}`}>
          <span className={styles.statLabel}>{card.label}</span>
          <span className={styles.statValue}>{card.value}</span>
        </div>
      ))}
    </div>
  );
}
