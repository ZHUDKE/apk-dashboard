import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/baseApi';
import { useDebounce } from '@/shared/hooks';
import { Card } from '@/shared/ui';
import { useGetSamplesQuery, useGetStatsQuery } from '../api/statsApi';
import { SamplesTable, type SamplesFilters } from '../ui/SamplesTable';

const PAGE_SIZE = 10;

export interface SamplesTableContainerProps {
  /** The page decides what selecting a sample means, so this feature does not import samples. */
  onSelectSample: (sha256: string) => void;
}

export function SamplesTableContainer({ onSelectSample }: SamplesTableContainerProps) {
  const [filters, setFilters] = useState<SamplesFilters>({ q: '', verdict: '', family: '' });
  const [page, setPage] = useState(1);
  const debouncedQuery = useDebounce(filters.q, 350);

  const { data, error, isLoading, isFetching, refetch } = useGetSamplesQuery({
    q: debouncedQuery,
    verdict: filters.verdict,
    family: filters.family,
    page,
    pageSize: PAGE_SIZE,
  });
  // Shares the cache entry with StatsContainer, so no extra request is made.
  const { data: stats } = useGetStatsQuery(false);
  const families = stats?.byFamily.map((f) => f.family).sort() ?? [];

  const changeFilters = (next: SamplesFilters) => {
    setFilters(next);
    setPage(1);
  };

  return (
    <Card title="Samples">
      <SamplesTable
        samples={data?.items ?? []}
        total={data?.total ?? 0}
        page={page}
        pageSize={PAGE_SIZE}
        filters={filters}
        families={families}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error ? getErrorMessage(error) : null}
        onFiltersChange={changeFilters}
        onPageChange={setPage}
        onSelect={onSelectSample}
        onRetry={() => void refetch()}
      />
    </Card>
  );
}
