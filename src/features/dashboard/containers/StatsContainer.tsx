import { useState } from 'react';
import { getErrorMessage } from '@/shared/api/baseApi';
import { Button, Card, ErrorState, Spinner } from '@/shared/ui';
import { useGetStatsQuery } from '../api/statsApi';
import { DetectionTimeline } from '../ui/DetectionTimeline';
import { FamilyBarChart } from '../ui/FamilyBarChart';
import { StatCards } from '../ui/StatCards';
import styles from '../ui/dashboard.module.css';

export function StatsContainer() {
  const [simulateFailure, setSimulateFailure] = useState(false);
  const { data, error, isLoading, isFetching, refetch } = useGetStatsQuery(simulateFailure);

  const retry = () => {
    // Retry asks for the normal endpoint. If it was already normal, refetch it.
    if (simulateFailure) setSimulateFailure(false);
    else void refetch();
  };

  const actions = (
    <Button variant="secondary" size="sm" onClick={() => setSimulateFailure(true)} disabled={isFetching}>
      Simulate error
    </Button>
  );

  let body;
  if (isLoading || (isFetching && !data && !error)) body = <Spinner label="Loading statistics…" />;
  else if (error) body = <ErrorState title="Statistics are unavailable" message={getErrorMessage(error)} onRetry={retry} />;
  else if (data)
    body = (
      <div className={styles.statsBlock}>
        <StatCards total={data.total} malware={data.malware} benign={data.benign} />
        <div className={styles.charts}>
          <Card title="Malware by family">
            <FamilyBarChart data={data.byFamily} />
          </Card>
          <Card title="Detections by month">
            <DetectionTimeline data={data.byMonth} />
          </Card>
        </div>
      </div>
    );

  return (
    <Card title="Overview" actions={actions}>
      {body}
    </Card>
  );
}
