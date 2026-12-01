import axios, { AxiosError } from 'axios';
import { IAM_API_BASE } from '@/ENV';
import type { AccessRequest, EmbedSession, InviteInfo, Me, ProjectRef } from '@/api/types';

export const http = axios.create({
  baseURL: IAM_API_BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Every non-GET request must carry X-Project (CSRF guard on the server).
http.interceptors.request.use((cfg) => {
  if ((cfg.method || 'get').toLowerCase() !== 'get') cfg.headers.set('X-Project', 'IAM');
  return cfg;
});

// Pages that require a session register this; a 401 sends the user to /login.
let onUnauthenticated: (() => void) | null = null;
export function setUnauthenticatedHandler(fn: (() => void) | null) {
  onUnauthenticated = fn;
}
http.interceptors.response.use(
  (r) => r,
  (err: AxiosError) => {
    if (err.response?.status === 401 && onUnauthenticated) onUnauthenticated();
    return Promise.reject(err);
  },
);

export interface ApiErrorBody {
  error?: string;
  attempts_left?: number;
  locked_until?: string;
  rules?: string[];
  current_email?: string;
  email?: string;
}
export function errBody(e: unknown): ApiErrorBody {
  return ((e as AxiosError)?.response?.data as ApiErrorBody) || {};
}
export function errStatus(e: unknown): number | undefined {
  return (e as AxiosError)?.response?.status;
}

export const api = {
  login: (email: string, password: string) => http.post<Me>('/auth/login', { email, password }).then((r) => r.data),
  embedSession: (session_id: string, url: string, replace: boolean) =>
    http.post<EmbedSession>('/auth/embed-session', { session_id, url, replace }).then((r) => r.data),
  logout: () => http.post('/auth/logout').then(() => undefined),
  forgot: (email: string) => http.post('/auth/forgot-password', { email }).then(() => undefined),
  checkReset: (token: string) =>
    http.get<{ email_hint: string }>(`/auth/reset-password/${encodeURIComponent(token)}`).then((r) => r.data),
  reset: (token: string, password: string) => http.post('/auth/reset-password', { token, password }).then(() => undefined),
  checkInvite: (token: string) =>
    http.get<InviteInfo>(`/auth/invite/${encodeURIComponent(token)}`).then((r) => r.data),
  acceptInvite: (token: string, password: string, name?: string) =>
    http.post<Me>('/auth/invite/accept', { token, password, name: name || undefined }).then((r) => r.data),
  me: () => http.get<Me>('/me').then((r) => r.data),
  patchMe: (name: string) => http.patch<Me>('/me', { name }).then((r) => r.data),
  changePassword: (current_password: string, new_password: string) =>
    http.post('/me/password', { current_password, new_password }).then(() => undefined),
  logoutAll: () => http.post('/me/logout-all').then(() => undefined),
  openProject: (code: string) =>
    http.post<{ url: string }>(`/me/projects/${encodeURIComponent(code)}/open`).then((r) => r.data),
  requestable: () => http.get<{ projects: ProjectRef[] }>('/me/requestable-projects').then((r) => r.data.projects),
  myRequests: () => http.get<{ requests: AccessRequest[] }>('/me/access-requests').then((r) => r.data.requests),
  requestAccess: (project_code: string, note?: string) =>
    http.post<AccessRequest>('/me/access-requests', { project_code, note: note || undefined }).then((r) => r.data),
};
