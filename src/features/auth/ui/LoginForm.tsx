import { useState, type FormEvent } from 'react';
import { isEmail } from '@/shared/lib/format';
import { Button } from '@/shared/ui';
import styles from './auth.module.css';

export interface LoginFormProps {
  onSubmit: (values: { email: string; password: string }) => void;
  isSubmitting: boolean;
  serverError: string | null;
  demoAccounts: { email: string; label: string }[];
  demoPassword: string;
}

interface FieldErrors {
  email?: string;
  password?: string;
}

function validate(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!email.trim()) errors.email = 'Email is required';
  else if (!isEmail(email)) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  else if (password.length < 4) errors.password = 'Password must have at least 4 characters';
  return errors;
}

export function LoginForm({ onSubmit, isSubmitting, serverError, demoAccounts, demoPassword }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate(email, password);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onSubmit({ email: email.trim(), password });
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <label className={styles.field}>
        <span>Email</span>
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
        />
        {errors.email && (
          <small id="login-email-error" className={styles.fieldError}>
            {errors.email}
          </small>
        )}
      </label>
      <label className={styles.field}>
        <span>Password</span>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'login-password-error' : undefined}
        />
        {errors.password && (
          <small id="login-password-error" className={styles.fieldError}>
            {errors.password}
          </small>
        )}
      </label>

      {serverError && (
        <p className={styles.serverError} role="alert">
          {serverError}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Signing in…' : 'Sign in'}
      </Button>

      <div className={styles.demo}>
        <span>Demo accounts, password <code>{demoPassword}</code>:</span>
        <div className={styles.demoButtons}>
          {demoAccounts.map((account) => (
            <Button key={account.email} variant="secondary" size="sm" onClick={() => fillDemo(account.email)}>
              {account.label}
            </Button>
          ))}
        </div>
      </div>
    </form>
  );
}
