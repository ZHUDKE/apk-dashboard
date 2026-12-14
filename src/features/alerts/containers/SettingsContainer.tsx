import { getErrorMessage } from '@/shared/api/baseApi';
import { useAppDispatch } from '@/shared/hooks';
import type { Settings } from '@/shared/types/domain';
import { Card, ErrorState, Spinner } from '@/shared/ui';
import { useGetSettingsQuery, useUpdateSettingsMutation } from '../api/settingsApi';
import { alertAdded } from '../model/alertsSlice';
import { SettingsForm } from '../ui/SettingsForm';
import styles from '../ui/alerts.module.css';

export function SettingsContainer({ readOnly }: { readOnly: boolean }) {
  const dispatch = useAppDispatch();
  const { data, error, isLoading, refetch, fulfilledTimeStamp } = useGetSettingsQuery();
  const [updateSettings, { isLoading: isSaving }] = useUpdateSettingsMutation();

  const save = async (values: Settings) => {
    try {
      await updateSettings(values).unwrap();
      dispatch(alertAdded({ type: 'success', message: 'Settings saved' }));
    } catch (err) {
      dispatch(alertAdded({ type: 'error', message: `Settings were not saved: ${getErrorMessage(err)}` }));
    }
  };

  let body;
  if (isLoading) body = <Spinner label="Loading settings…" />;
  else if (error) body = <ErrorState message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  else if (data)
    body = (
      // The key resets the form state whenever fresh values arrive from the server.
      <SettingsForm
        key={fulfilledTimeStamp}
        initialValues={data}
        readOnly={readOnly}
        isSaving={isSaving}
        onSave={save}
      />
    );

  return (
    <Card title="Analysis settings">
      {readOnly && (
        <p className={styles.readOnlyNote}>You are signed in as an analyst. Only administrators can change settings.</p>
      )}
      {body}
    </Card>
  );
}
