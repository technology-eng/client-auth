import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import AuthShell, { Field, inputCls } from '@/components/AuthShell';
import { Button } from '@/components/ui/button';
import { api, errBody, errStatus } from '@/services/api';
import { ME_KEY } from '@/lib/auth';
import type { ProjectRef } from '@/api/types';

// Page 4: /auth/invite/:token. Set name + password, get signed in, go to the picker.
export default function InvitePage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const check = useQuery({ queryKey: ['invite-check', token], queryFn: () => api.checkInvite(token), retry: false });

  const [name, setName] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [rules, setRules] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [expiredOnSubmit, setExpiredOnSubmit] = useState(false);

  useEffect(() => {
    if (check.data?.name) setName((n) => n || check.data!.name);
  }, [check.data]);

  const expired = (e: unknown) => errStatus(e) === 410 || errBody(e).error === 'link_expired';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setRules([]);
    if (pw !== pw2) return setError('Passwords do not match');
    setBusy(true);
    try {
      const me = await api.acceptInvite(token, pw, name.trim());
      qc.setQueryData(ME_KEY, me);
      navigate('/projects', { replace: true });
    } catch (err) {
      const b = errBody(err);
      if (expired(err)) setExpiredOnSubmit(true);
      else if (b.error === 'weak_password') {
        setError('Choose a stronger password');
        setRules(b.rules || []);
      } else if (b.error === 'invalid_request') setError('Please fill in every field.');
      else setError('Could not set up your account. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (check.isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;

  if (expiredOnSubmit || (check.isError && expired(check.error))) {
    return (
      <AuthShell title="Link expired">
        <p className="text-sm">This invite link has expired or was already used.</p>
        <p className="mt-2 text-sm text-muted-foreground">Ask your admin to send you a new invite.</p>
      </AuthShell>
    );
  }
  if (check.isError) {
    return (
      <AuthShell title="Accept invite">
        <p className="text-sm text-destructive">Could not check this link. Please try again.</p>
      </AuthShell>
    );
  }

  const info = check.data!;
  return (
    <AuthShell title="Set up your account">
      <p className="mb-3 text-sm text-muted-foreground">For <span className="font-medium text-foreground">{info.email}</span></p>
      {info.projects.length > 0 && (
        <div className="mb-4">
          <div className="mb-1 text-sm font-medium">You get access to</div>
          <ProjectList projects={info.projects} />
        </div>
      )}
      <form onSubmit={submit}>
        <Field label="Your name">
          <input className={inputCls} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Password">
          <input className={inputCls} type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <Field label="Repeat password">
          <input className={inputCls} type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </Field>
        {error && <p className="mb-2 text-sm text-destructive" role="alert">{error}</p>}
        {rules.length > 0 && (
          <ul className="mb-3 list-disc pl-5 text-sm text-muted-foreground">
            {rules.map((r) => <li key={r}>{r}</li>)}
          </ul>
        )}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving…' : 'Set password and sign in'}</Button>
      </form>
    </AuthShell>
  );
}

function ProjectList({ projects }: { projects: ProjectRef[] }) {
  const byClient = new Map<string, { name: string; items: ProjectRef[] }>();
  for (const p of projects) {
    const k = p.client?.code || '';
    if (!byClient.has(k)) byClient.set(k, { name: p.client?.name || '', items: [] });
    byClient.get(k)!.items.push(p);
  }
  return (
    <ul className="space-y-1 rounded-md border bg-muted/40 p-3 text-sm">
      {[...byClient.entries()].map(([k, g]) => (
        <li key={k}>
          {g.name && <span className="text-muted-foreground">{g.name}: </span>}
          {g.items.map((p) => p.name).join(', ')}
        </li>
      ))}
    </ul>
  );
}
