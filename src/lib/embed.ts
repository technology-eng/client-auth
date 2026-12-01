import { EMBED_PARENT_ORIGINS } from '@/ENV';

export const isFramed = window.self !== window.top;

const ancestors = Array.from(window.location.ancestorOrigins ?? []);
export const isAllowedParent = isFramed && ancestors.every((o) => EMBED_PARENT_ORIGINS.includes(o));

function takeSessionId(): string | null {
  if (!/\/embed\/?$/.test(window.location.pathname) || !window.location.hash) return null;
  const sid = new URLSearchParams(window.location.hash.slice(1)).get('sid');
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  return sid;
}

export const embedSessionId = takeSessionId();

type EmbedMessage = { type: 'ready' } | { type: 'error'; code: string } | { type: 'session_expired' };

export function tellParent(message: EmbedMessage) {
  if (!isFramed) return;
  const known = window.location.ancestorOrigins?.[0];
  const targets = known ? EMBED_PARENT_ORIGINS.filter((o) => o === known) : EMBED_PARENT_ORIGINS;
  targets.forEach((origin) => window.parent.postMessage({ source: 'smytten-iam', ...message }, origin));
}
