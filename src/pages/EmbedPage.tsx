import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthShell from '@/components/AuthShell';
import { Button } from '@/components/ui/button';
import { embedSessionId, isAllowedParent, tellParent } from '@/lib/embed';
import { api, errBody } from '@/services/api';

const MESSAGES: Record<string, string> = {
  invalid_session: 'Your Pulse session has ended. Sign in to Pulse again.',
  no_iam_account: "You don't have an account for this project. Ask your admin for access.",
  account_not_active: 'Your project account is not active. Ask your admin.',
  no_access: "You don't have access to this project. Ask your admin for access.",
  unknown_project: 'This project link is not valid.',
  rate_limited: 'Too many attempts. Try again in a minute.',
  identity_unavailable: 'Sign-in is unavailable right now. Try again shortly.',
  embed_disabled: 'Embedded projects are not switched on.',
};

type State =
  | { kind: 'loading' }
  | { kind: 'confirm'; current: string; next: string }
  | { kind: 'error'; code: string };

export default function EmbedPage() {
  const [params] = useSearchParams();
  const url = params.get('url') ?? '';
  const [state, setState] = useState<State>({ kind: 'loading' });
  const started = useRef(false);

  const signIn = useCallback(
    async (replace: boolean) => {
      setState({ kind: 'loading' });
      try {
        const out = await api.embedSession(embedSessionId ?? '', url, replace);
        tellParent({ type: 'ready' });
        window.location.replace(out.url);
      } catch (err) {
        const b = errBody(err);
        if (b.error === 'different_user') {
          setState({ kind: 'confirm', current: b.current_email ?? '', next: b.email ?? '' });
          return;
        }
        const code = b.error || 'identity_unavailable';
        tellParent({ type: 'error', code });
        setState({ kind: 'error', code });
      }
    },
    [url],
  );

  useEffect(() => {
    if (started.current || !isAllowedParent) return;
    started.current = true;
    if (!embedSessionId) {
      tellParent({ type: 'error', code: 'invalid_session' });
      setState({ kind: 'error', code: 'invalid_session' });
      return;
    }
    void signIn(false);
  }, [signIn]);

  if (!isAllowedParent) {
    return (
      <AuthShell title="Open this from Pulse">
        <p className="text-sm text-muted-foreground">This page only works inside Smytten Pulse.</p>
      </AuthShell>
    );
  }
  if (state.kind === 'confirm') {
    return (
      <AuthShell title="Switch account?">
        <p className="mb-4 text-sm">
          You're signed in as <b>{state.current}</b>. Pulse is signed in as <b>{state.next}</b>.
        </p>
        <Button className="w-full" onClick={() => void signIn(true)}>Continue as {state.next}</Button>
      </AuthShell>
    );
  }
  if (state.kind === 'error') {
    return (
      <AuthShell title="Couldn't open the project">
        <p className="text-sm text-destructive" role="alert">
          {MESSAGES[state.code] ?? 'Something went wrong. Try again shortly.'}
        </p>
      </AuthShell>
    );
  }
  return <div className="p-8 text-sm text-muted-foreground">Opening project…</div>;
}
