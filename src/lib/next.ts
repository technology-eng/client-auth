// Only follow ?next= to localhost, this host, or *.smyttenpulse.ai.
export function safeNext(next: string | null): string | null {
  if (!next) return null;
  try {
    const u = new URL(next, window.location.origin);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const h = u.hostname;
    if (h === 'localhost' || h === window.location.hostname || h === 'smyttenpulse.ai' || h.endsWith('.smyttenpulse.ai')) {
      return u.toString();
    }
  } catch {
    /* fall through */
  }
  return null;
}

// next can be same-origin under /auth (SPA path) or elsewhere (full navigation).
export function goNext(next: string | null, navigate: (to: string, o?: { replace: boolean }) => void) {
  const ok = safeNext(next);
  if (!ok) return navigate('/projects', { replace: true });
  const u = new URL(ok);
  if (u.origin === window.location.origin && u.pathname.startsWith('/auth/')) {
    navigate(u.pathname.slice('/auth'.length) + u.search + u.hash, { replace: true });
  } else {
    window.location.assign(ok);
  }
}
