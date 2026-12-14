import type { Role } from '@/shared/types/domain';
import { Badge, Button } from '@/shared/ui';
import styles from './auth.module.css';

export interface UserMenuProps {
  name: string;
  email: string;
  role: Role;
  onLogout: () => void;
}

export function UserMenu({ name, email, role, onLogout }: UserMenuProps) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={styles.userMenu}>
      <span className={styles.avatar} aria-hidden="true">
        {initials}
      </span>
      <span className={styles.userText}>
        <strong>{name}</strong>
        <small>{email}</small>
      </span>
      <Badge tone={role === 'admin' ? 'info' : 'neutral'}>{role}</Badge>
      <Button variant="ghost" size="sm" onClick={onLogout}>
        Logout
      </Button>
    </div>
  );
}
