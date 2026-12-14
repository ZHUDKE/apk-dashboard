import { useState, type FormEvent } from 'react';
import { formatPercent } from '@/shared/lib/format';
import type { Settings } from '@/shared/types/domain';
import { Button } from '@/shared/ui';
import styles from './alerts.module.css';

export interface SettingsFormProps {
  initialValues: Settings;
  readOnly: boolean;
  isSaving: boolean;
  onSave: (values: Settings) => void;
}

const INTERVALS = [500, 1000, 2000, 5000];

export function SettingsForm({ initialValues, readOnly, isSaving, onSave }: SettingsFormProps) {
  const [values, setValues] = useState<Settings>(initialValues);
  const dirty = JSON.stringify(values) !== JSON.stringify(initialValues);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!readOnly) onSave(values);
  };

  return (
    <form className={styles.settingsForm} onSubmit={handleSubmit}>
      <fieldset disabled={readOnly || isSaving} className={styles.fieldset}>
        <label className={styles.setting}>
          <span className={styles.settingName}>Confidence threshold</span>
          <span className={styles.settingHelp}>
            Samples with a lower confidence get a Low confidence badge on their page.
          </span>
          <span className={styles.rangeRow}>
            <input
              type="range"
              min={0.5}
              max={0.95}
              step={0.05}
              value={values.confidenceThreshold}
              onChange={(e) => setValues({ ...values, confidenceThreshold: Number(e.target.value) })}
            />
            <output>{formatPercent(values.confidenceThreshold, 0)}</output>
          </span>
        </label>

        <label className={styles.setting}>
          <span className={styles.settingName}>Job polling interval</span>
          <span className={styles.settingHelp}>How often the jobs page asks the server for job progress.</span>
          <select
            value={values.pollingIntervalMs}
            onChange={(e) => setValues({ ...values, pollingIntervalMs: Number(e.target.value) })}
          >
            {INTERVALS.map((ms) => (
              <option key={ms} value={ms}>
                {ms / 1000} s
              </option>
            ))}
          </select>
        </label>

        <label className={`${styles.setting} ${styles.checkboxSetting}`}>
          <input
            type="checkbox"
            checked={values.notificationsEnabled}
            onChange={(e) => setValues({ ...values, notificationsEnabled: e.target.checked })}
          />
          <span>
            <span className={styles.settingName}>Toast notifications</span>
            <span className={styles.settingHelp}>
              When off, alerts still appear in the bell but no toast pops up.
            </span>
          </span>
        </label>
      </fieldset>

      {!readOnly && (
        <div className={styles.formFooter}>
          <Button variant="secondary" onClick={() => setValues(initialValues)} disabled={!dirty || isSaving}>
            Reset
          </Button>
          <Button type="submit" disabled={!dirty || isSaving}>
            {isSaving ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      )}
    </form>
  );
}
