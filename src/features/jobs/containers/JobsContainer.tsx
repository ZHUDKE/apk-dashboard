import { useEffect, useState } from 'react';
import { getErrorMessage } from '@/shared/api/baseApi';
import { useAppDispatch, useAppSelector } from '@/shared/hooks';
import { Button, Card, ErrorState, Spinner } from '@/shared/ui';
import { useCreateJobMutation, useGetJobsQuery, useGetKnownHashesQuery } from '../api/jobsApi';
import { isJobActive } from '../hooks/useJobPolling';
import { fetchJobHistory } from '../model/fetchJobHistory';
import { selectJobHistory } from '../model/jobsSlice';
import { JobHistoryTable } from '../ui/JobHistoryTable';
import { JobsList } from '../ui/JobsList';
import { SubmitJobForm } from '../ui/SubmitJobForm';
import { JobPoller } from './JobPoller';
import styles from '../ui/jobs.module.css';

export function JobsContainer() {
  const dispatch = useAppDispatch();
  const [sha256, setSha256] = useState('');

  // RTK Query: cache, loading flags and errors come for free.
  const jobsQuery = useGetJobsQuery();
  const { data: knownHashes = [] } = useGetKnownHashesQuery();
  const [createJob, createState] = useCreateJobMutation();

  // createAsyncThunk: the same lifecycle written by hand in jobsSlice.
  const history = useAppSelector(selectJobHistory);
  useEffect(() => {
    const request = dispatch(fetchJobHistory());
    return () => request.abort();
  }, [dispatch]);

  const jobs = jobsQuery.data ?? [];
  const activeJobs = jobs.filter(isJobActive);

  const submit = async (hash: string) => {
    try {
      await createJob({ sha256: hash }).unwrap();
      setSha256('');
    } catch {
      // createState.error is rendered by the form.
    }
  };

  const pickRandom = () => {
    const hash = knownHashes[Math.floor(Math.random() * knownHashes.length)];
    if (hash) setSha256(hash);
  };

  return (
    <div className={styles.columns}>
      {activeJobs.map((job) => (
        <JobPoller key={job.id} job={job} />
      ))}

      <Card title="Submit APK for analysis">
        <SubmitJobForm
          value={sha256}
          onChange={setSha256}
          onSubmit={submit}
          onPickRandom={pickRandom}
          canPickRandom={knownHashes.length > 0}
          isSubmitting={createState.isLoading}
          serverError={createState.error ? getErrorMessage(createState.error) : null}
        />
      </Card>

      <Card title={`Current jobs${activeJobs.length ? ` · ${activeJobs.length} running` : ''}`}>
        {jobsQuery.isLoading ? (
          <Spinner label="Loading jobs…" />
        ) : jobsQuery.error ? (
          <ErrorState message={getErrorMessage(jobsQuery.error)} onRetry={() => void jobsQuery.refetch()} />
        ) : (
          <JobsList jobs={jobs} />
        )}
      </Card>

      <Card
        title="Job history"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void dispatch(fetchJobHistory())}
            disabled={history.status === 'loading'}
          >
            Reload
          </Button>
        }
      >
        <JobHistoryTable
          status={history.status}
          items={history.items}
          error={history.error}
          onRetry={() => void dispatch(fetchJobHistory())}
        />
      </Card>
    </div>
  );
}
