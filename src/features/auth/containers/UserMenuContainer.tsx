import { useAuth } from '../hooks/useAuth';
import { UserMenu } from '../ui/UserMenu';

export function UserMenuContainer() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return <UserMenu name={user.name} email={user.email} role={user.role} onLogout={logout} />;
}
