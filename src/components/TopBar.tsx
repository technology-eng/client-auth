import { NavLink, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { ME_KEY } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import type { User } from '@/api/types';

export default function TopBar({ user }: { user: User }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const link = ({ isActive }: { isActive: boolean }) =>
    `text-sm ${isActive ? 'font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground'}`;

  const signOut = async () => {
    try {
      await api.logout();
    } finally {
      qc.removeQueries({ queryKey: ME_KEY });
      navigate('/login', { replace: true });
    }
  };

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-6">
        <span className="font-semibold">Smytten <span className="text-primary">Pulse</span></span>
        <nav className="flex gap-4">
          <NavLink to="/projects" className={link}>Projects</NavLink>
          <NavLink to="/profile" className={link}>Profile</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{user.name || user.email}</span>
          <Button variant="outline" size="sm" onClick={signOut}>Sign out</Button>
        </div>
      </div>
    </header>
  );
}
