import { useNavigate } from 'react-router';
import { getErrorMessage } from '@/shared/api/baseApi';
import { useLoginMutation } from '../api/authApi';
import { LoginForm } from '../ui/LoginForm';

const DEMO_ACCOUNTS = [
  { email: 'analyst@aitu.kz', label: 'Analyst' },
  { email: 'admin@aitu.kz', label: 'Admin' },
];

export function LoginContainer({ redirectTo = '/dashboard' }: { redirectTo?: string }) {
  const [login, { isLoading, error }] = useLoginMutation();
  const navigate = useNavigate();

  const handleSubmit = async (values: { email: string; password: string }) => {
    try {
      await login(values).unwrap();
      navigate(redirectTo, { replace: true });
    } catch {
      // The mutation state holds the error and the form shows it.
    }
  };

  return (
    <LoginForm
      onSubmit={handleSubmit}
      isSubmitting={isLoading}
      serverError={error ? getErrorMessage(error) : null}
      demoAccounts={DEMO_ACCOUNTS}
      demoPassword="demo"
    />
  );
}
