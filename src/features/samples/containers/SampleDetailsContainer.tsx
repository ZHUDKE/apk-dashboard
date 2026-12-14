import { useEffect, useMemo } from 'react';
import { getErrorMessage } from '@/shared/api/baseApi';
import { useAppDispatch, useAppSelector } from '@/shared/hooks';
import { selectConfidenceThreshold } from '@/shared/model/storeContract';
import { Card, EmptyState, ErrorState, Spinner } from '@/shared/ui';
import { useGetCallGraphQuery, useGetFeatureImportanceQuery, useGetSampleQuery } from '../api/samplesApi';
import { layoutCallGraph } from '../model/callGraphLayout';
import { selectSample } from '../model/selectionSlice';
import { CallGraphView } from '../ui/CallGraphView';
import { FeatureImportanceChart } from '../ui/FeatureImportanceChart';
import { VerdictCard } from '../ui/VerdictCard';
import styles from '../ui/samples.module.css';

function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 404;
}

export function SampleDetailsContainer({ sha256 }: { sha256: string }) {
  const dispatch = useAppDispatch();
  // Owned by the settings feature, read through the shared store contract.
  const threshold = useAppSelector(selectConfidenceThreshold);

  const sampleQuery = useGetSampleQuery(sha256);
  const sample = sampleQuery.data;
  const graphQuery = useGetCallGraphQuery(sha256, { skip: !sample?.hasGraph });
  const importanceQuery = useGetFeatureImportanceQuery(sha256, { skip: !sample });

  // Keeps the selection in sync when the page is opened directly by URL.
  useEffect(() => {
    if (sample) dispatch(selectSample(sample.sha256));
  }, [dispatch, sample]);

  const layout = useMemo(() => (graphQuery.data ? layoutCallGraph(graphQuery.data) : null), [graphQuery.data]);

  if (sampleQuery.isLoading) return <Spinner label="Loading sample…" />;
  if (sampleQuery.error) {
    return isNotFound(sampleQuery.error) ? (
      <EmptyState title="Sample not found">No sample with this SHA-256 exists in the collection.</EmptyState>
    ) : (
      <ErrorState message={getErrorMessage(sampleQuery.error)} onRetry={() => void sampleQuery.refetch()} />
    );
  }
  if (!sample) return null;

  let graphBody;
  if (!sample.hasGraph) {
    graphBody = (
      <EmptyState title="No call graph for this sample">
        Call graphs were extracted only for a few demo samples. Open one with a graph from the dashboard, for example
        a malware sample from the first pages.
      </EmptyState>
    );
  } else if (graphQuery.isLoading) graphBody = <Spinner label="Loading call graph…" />;
  else if (graphQuery.error)
    graphBody = <ErrorState message={getErrorMessage(graphQuery.error)} onRetry={() => void graphQuery.refetch()} />;
  else if (layout && graphQuery.data) graphBody = <CallGraphView nodes={layout} edges={graphQuery.data.edges} />;

  let importanceBody;
  if (importanceQuery.isLoading) importanceBody = <Spinner label="Loading explanation…" />;
  else if (importanceQuery.error)
    importanceBody = (
      <ErrorState message={getErrorMessage(importanceQuery.error)} onRetry={() => void importanceQuery.refetch()} />
    );
  else importanceBody = <FeatureImportanceChart data={importanceQuery.data ?? []} />;

  return (
    <div className={styles.layout}>
      <Card title="Verdict">
        <VerdictCard sample={sample} threshold={threshold} isLowConfidence={sample.confidence < threshold} />
      </Card>
      <Card title="Function call graph">{graphBody}</Card>
      <Card title="Feature importance">{importanceBody}</Card>
    </div>
  );
}
