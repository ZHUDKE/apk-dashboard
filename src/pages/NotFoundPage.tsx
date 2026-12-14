import { Link } from 'react-router';
import { EmptyState } from '@/shared/ui';

export function NotFoundPage() {
  return (
    <EmptyState title="Page not found">
      The page does not exist. <Link to="/dashboard">Back to the dashboard</Link>.
    </EmptyState>
  );
}
