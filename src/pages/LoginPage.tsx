import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import AuthShell, { Field, inputCls } from '@/components/AuthShell';
import { Button } from '@/components/ui/button';
import { api, errBody } from '@/services/api';
import { ME_KEY } from '@/lib/auth';
import { isFramed, tellParent } from '@/lib/embed';
import { goNext } from '@/lib/next';
import { formatIstClock } from '@/lib/time';

export default function LoginPage() {
  const [params] = useSearchParams();
  const next = params.get('next');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already signed in? Skip the form.
  useEffect(() => {
    if (isFramed) {
      tellParent({ type: 'session_expired' });
      return;
    }
    let live = true;
    api.me().then(
      (me) => {
        if (!live) return;
        if (me.embed) return setChecking(false);
        qc.setQueryData(ME_KEY, me);
        goNext(next, navigate);
      },
      () => live && setChecking(false),
    );
    return () => {
      live = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const me = await api.login(email.trim(), password);
      qc.setQueryData(ME_KEY, me);
      goNext(next, navigate);
    } catch (err) {
      const b = errBody(err);
      if (b.error === 'invalid_credentials') {
        setError(
          'Wrong email or password' + (typeof b.attempts_left === 'number' ? ` - ${b.attempts_left} attempts left` : ''),
        );
      } else if (b.error === 'locked') {
        setError(`Too many attempts. Try again at ${formatIstClock(b.locked_until)}`);
      } else if (b.error === 'deactivated') {
        setError('This account is deactivated. Contact your admin.');
      } else {
        setError('Could not sign in. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  if (isFramed) {
    return (
      <AuthShell title="Session ended">
        <p className="text-sm text-muted-foreground">Reopen this project from Pulse to continue.</p>
      </AuthShell>
    );
  }
  if (checking) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;

  return (
    <AuthShell title="Sign in">
      {notice && <p className="mb-3 rounded-md bg-muted p-2 text-sm">{notice}</p>}
      <form onSubmit={submit}>
        <Field label="Email">
          <input className={inputCls} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <input className={inputCls} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p className="mb-3 text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <div className="mt-4 text-sm">
        <Link to="/forgot" className="text-primary hover:underline">Forgot password?</Link>
      </div>
    </AuthShell>
  );
}
