import { FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import AuthShell, { Field, inputCls } from '@/components/AuthShell';
import { Button } from '@/components/ui/button';
import { api, errBody, errStatus } from '@/services/api';

export default function ResetPage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const check = useQuery({ queryKey: ['reset-check', token], queryFn: () => api.checkReset(token), retry: false });

  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [rules, setRules] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const expired = (e: unknown) => errStatus(e) === 410 || errBody(e).error === 'link_expired';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setRules([]);
    if (pw !== pw2) return setError('Passwords do not match');
    setBusy(true);
    try {
      await api.reset(token, pw);
      navigate('/login', { replace: true, state: { notice: 'Password changed, sign in' } });
    } catch (err) {
      const b = errBody(err);
      if (expired(err)) setError('This link has expired or was used');
      else if (b.error === 'weak_password') {
        setError('Choose a stronger password');
        setRules(b.rules || []);
      } else setError('Could not change the password. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (check.isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;

  if (check.isError && expired(check.error)) {
    return (
      <AuthShell title="Reset password">
        <p className="text-sm">This link has expired or was used</p>
        <div className="mt-4 text-sm"><Link to="/forgot" className="text-primary hover:underline">Request a new link</Link></div>
      </AuthShell>
    );
  }
  if (check.isError) {
    return (
      <AuthShell title="Reset password">
        <p className="text-sm text-destructive">Could not check this link. Please try again.</p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set a new password">
      {check.data?.email_hint && <p className="mb-3 text-sm text-muted-foreground">For {check.data.email_hint}</p>}
      <form onSubmit={submit}>
        <Field label="New password">
          <input className={inputCls} type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <Field label="Repeat new password">
          <input className={inputCls} type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </Field>
        {error && <p className="mb-2 text-sm text-destructive" role="alert">{error}</p>}
        {rules.length > 0 && (
          <ul className="mb-3 list-disc pl-5 text-sm text-muted-foreground">
            {rules.map((r) => <li key={r}>{r}</li>)}
          </ul>
        )}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
      </form>
    </AuthShell>
  );
}
