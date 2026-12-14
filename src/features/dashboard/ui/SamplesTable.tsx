import { formatDate, formatPercent, formatSizeKb, shortHash } from '@/shared/lib/format';
import type { Sample, Verdict } from '@/shared/types/domain';
import { Badge, Button, EmptyState, ErrorState } from '@/shared/ui';
import styles from './dashboard.module.css';

export interface SamplesFilters {
  q: string;
  verdict: Verdict | '';
  family: string;
}

export interface SamplesTableProps {
  samples: Sample[];
  total: number;
  page: number;
  pageSize: number;
  filters: SamplesFilters;
  families: string[];
  isLoading?: boolean;
  isFetching?: boolean;
  error?: string | null;
  onFiltersChange: (filters: SamplesFilters) => void;
  onPageChange: (page: number) => void;
  onSelect: (sha256: string) => void;
  onRetry?: () => void;
}

export function SamplesTable({
  samples,
  total,
  page,
  pageSize,
  filters,
  families,
  isLoading = false,
  isFetching = false,
  error = null,
  onFiltersChange,
  onPageChange,
  onSelect,
  onRetry,
}: SamplesTableProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className={styles.tableBlock}>
      <div className={styles.filters}>
        <input
          type="search"
          placeholder="Search by SHA-256 or package name"
          aria-label="Search samples"
          value={filters.q}
          onChange={(e) => onFiltersChange({ ...filters, q: e.target.value })}
          className={styles.search}
        />
        <select
          aria-label="Filter by verdict"
          value={filters.verdict}
          onChange={(e) => onFiltersChange({ ...filters, verdict: e.target.value as Verdict | '' })}
        >
          <option value="">All verdicts</option>
          <option value="malware">Malware</option>
          <option value="benign">Benign</option>
        </select>
        <select
          aria-label="Filter by family"
          value={filters.family}
          onChange={(e) => onFiltersChange({ ...filters, family: e.target.value })}
        >
          <option value="">All families</option>
          {families.map((family) => (
            <option key={family} value={family}>
              {family}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <div className={styles.tableScroll} aria-busy={isFetching}>
          <table className={`${styles.table} ${isFetching ? styles.tableFetching : ''}`}>
            <thead>
              <tr>
                <th>SHA-256</th>
                <th>Package</th>
                <th>Verdict</th>
                <th>Family</th>
                <th className={styles.num}>Confidence</th>
                <th className={styles.num}>Size</th>
                <th>First seen</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {samples.map((sample) => (
                <tr
                  key={sample.sha256}
                  className={styles.row}
                  tabIndex={0}
                  onClick={() => onSelect(sample.sha256)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onSelect(sample.sha256);
                  }}
                  aria-label={`Open sample ${sample.packageName}`}
                >
                  <td className="mono" title={sample.sha256}>
                    {shortHash(sample.sha256)}
                  </td>
                  <td>{sample.packageName}</td>
                  <td>
                    <Badge tone={sample.verdict === 'malware' ? 'danger' : 'success'}>{sample.verdict}</Badge>
                  </td>
                  <td>{sample.family ?? '-'}</td>
                  <td className={styles.num}>{formatPercent(sample.confidence)}</td>
                  <td className={styles.num}>{formatSizeKb(sample.sizeKb)}</td>
                  <td>{formatDate(sample.firstSeen)}</td>
                  <td>{sample.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLoading && samples.length === 0 && <EmptyState title="No samples match the filters" />}
        </div>
      )}

      <div className={styles.pagination}>
        <span>
          {total} samples · page {Math.min(page, pageCount)} of {pageCount}
        </span>
        <div className={styles.paginationButtons}>
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Previous
          </Button>
          <Button variant="secondary" size="sm" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
