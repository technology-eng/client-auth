import { useEffect } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { setUnauthenticatedHandler } from '@/services/api';
import { useMe, ME_KEY } from '@/lib/auth';
import TopBar from './TopBar';

// Wraps signed-in pages. Any 401 from any call -> /login?next=<current full URL>.
export default function RequireAuth() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const me = useMe();

  useEffect(() => {
    const go = () => {
      qc.removeQueries({ queryKey: ME_KEY });
      navigate(`/login?next=${encodeURIComponent(window.location.href)}`, { replace: true });
    };
    setUnauthenticatedHandler(go);
    return () => setUnauthenticatedHandler(null);
  }, [navigate, qc]);

  if (me.isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (me.isError) {
    if ((me.error as any)?.response?.status === 401) {
      return <Navigate to={`/login?next=${encodeURIComponent(window.location.href)}`} replace />;
    }
    return <div className="p-8 text-sm text-destructive">Could not reach the sign-in service. Try again shortly.</div>;
  }
  return (
    <div className="min-h-screen bg-muted/40">
      <TopBar user={me.data!.user} />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
