import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { inputCls } from '@/components/AuthShell';
import { useMe } from '@/lib/auth';
import { api } from '@/services/api';
import { IAM_ADMIN_URL } from '@/ENV';
import { formatIst } from '@/lib/time';
import type { Project } from '@/api/types';
import RequestAccessDialog from './RequestAccessDialog';

export default function ProjectsPage() {
  const me = useMe();
  const [params] = useSearchParams();
  const [q, setQ] = useState('');
  const [dialog, setDialog] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const autoRan = useRef(false);

  const projects = me.data?.projects ?? [];
  const user = me.data?.user;

  const open = async (p: Project) => {
    setError(null);
    setOpening(p.code);
    try {
      const { url } = await api.openProject(p.code);
      window.location.assign(url);
    } catch {
      setOpening(null);
      setError('Could not open this project.');
    }
  };

  // Exactly one project and no ?choose=1: open it automatically.
  useEffect(() => {
    if (autoRan.current || !me.data) return;
    autoRan.current = true;
    if (projects.length === 1 && params.get('choose') !== '1') open(projects[0]);
  }, [me.data]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setOpening(null);
        me.refetch();
      }
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle
      ? projects.filter((p) => [p.name, p.code, p.client.name].some((s) => s.toLowerCase().includes(needle)))
      : projects;
    const map = new Map<string, Project[]>();
    for (const p of list) {
      const arr = map.get(p.client.name) || [];
      arr.push(p);
      map.set(p.client.name, arr);
    }
    return [...map.entries()];
  }, [projects, q]);

  const isAdmin = !!user && (user.is_super_admin || user.admin_of.length > 0);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <div className="ml-auto flex items-center gap-3">
          {isAdmin && (
            <a href={IAM_ADMIN_URL} className="text-sm text-primary hover:underline">Manage access</a>
          )}
          <Button variant="outline" size="sm" onClick={() => setDialog(true)}>Request access</Button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-lg border bg-card p-10 text-center">
          <p className="text-lg font-medium">No projects yet</p>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">Ask for access to a project to get started.</p>
          <Button onClick={() => setDialog(true)}>Request access</Button>
        </div>
      ) : (
        <>
          <input
            className={inputCls + ' mb-6 max-w-sm'}
            placeholder="Search projects"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {error && <p className="mb-3 text-sm text-destructive">{error}</p>}
          {groups.length === 0 && <p className="text-sm text-muted-foreground">No projects match your search.</p>}
          {groups.map(([client, items]) => (
            <section key={client} className="mb-8">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{client}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((p) => (
                  <button
                    key={p.code}
                    onClick={() => open(p)}
                    disabled={opening !== null}
                    className="rounded-lg border bg-card p-4 text-left shadow-sm transition-colors hover:border-primary disabled:opacity-60"
                  >
                    <div className="font-medium">{p.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{p.code}</div>
                    <div className="mt-3 text-xs text-muted-foreground">
                      {opening === p.code
                        ? 'Opening…'
                        : p.last_opened_at
                          ? `Last opened ${formatIst(p.last_opened_at)}`
                          : 'Not opened yet'}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
      {dialog && <RequestAccessDialog onClose={() => setDialog(false)} />}
    </div>
  );
}
