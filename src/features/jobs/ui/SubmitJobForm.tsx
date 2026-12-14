import { useState, type FormEvent } from 'react';
import { isSha256 } from '@/shared/lib/format';
import { Button } from '@/shared/ui';
import styles from './jobs.module.css';

export interface SubmitJobFormProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (sha256: string) => void;
  onPickRandom: () => void;
  canPickRandom: boolean;
  isSubmitting: boolean;
  serverError: string | null;
}

export function SubmitJobForm({
  value,
  onChange,
  onSubmit,
  onPickRandom,
  canPickRandom,
  isSubmitting,
  serverError,
}: SubmitJobFormProps) {
  const [touched, setTouched] = useState(false);
  const trimmed = value.trim();
  const validationError = !trimmed
    ? 'Enter a SHA-256 hash'
    : isSha256(trimmed)
      ? null
      : `SHA-256 must be exactly 64 hex characters (now ${trimmed.length})`;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!validationError) {
      onSubmit(trimmed.toLowerCase());
      setTouched(false);
    }
  };

  const showError = touched && validationError;

  return (
    <form className={styles.submitForm} onSubmit={handleSubmit} noValidate>
      <label className={styles.field}>
        <span>SHA-256 of the APK</span>
        <input
          className="mono"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="64 hex characters"
          spellCheck={false}
          aria-invalid={Boolean(showError)}
          aria-describedby="sha-error"
        />
      </label>
      <div className={styles.formActions}>
        <Button variant="secondary" onClick={onPickRandom} disabled={!canPickRandom}>
          Pick random
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Submitting…' : 'Submit for analysis'}
        </Button>
      </div>
      <small id="sha-error" className={styles.fieldError} role={showError || serverError ? 'alert' : undefined}>
        {showError ? validationError : serverError}
      </small>
    </form>
  );
}
