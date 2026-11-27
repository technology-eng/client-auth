import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, inputCls } from '@/components/AuthShell';
import { ME_KEY, useMe } from '@/lib/auth';
import { api, errBody } from '@/services/api';
import { formatIst } from '@/lib/time';

const pill: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

export default function ProfilePage() {
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const user = me.data!.user;
  const projects = me.data!.projects;

  const [name, setName] = useState(user.name);
  const [nameMsg, setNameMsg] = useState<string | null>(null);
  useEffect(() => setName(user.name), [user.name]);

  const saveName = useMutation({
    mutationFn: () => api.patchMe(name.trim()),
    onSuccess: (data) => {
      qc.setQueryData(ME_KEY, data);
      setNameMsg('Name saved');
    },
    onError: () => setNameMsg('Could not save the name'),
  });

  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [rules, setRules] = useState<string[]>([]);
  const [pwOk, setPwOk] = useState(false);
  const changePw = useMutation({
    mutationFn: () => api.changePassword(cur, pw),
    onSuccess: () => {
      setPwOk(true);
      setCur('');
      setPw('');
      setPw2('');
    },
    onError: (e) => {
      const b = errBody(e);
      if (b.error === 'wrong_password') setPwErr('Current password is wrong');
      else if (b.error === 'weak_password') {
        setPwErr('Choose a stronger password');
        setRules(b.rules || []);
      } else setPwErr('Could not change the password');
    },
  });
  const submitPw = (e: FormEvent) => {
    e.preventDefault();
    setPwErr(null);
    setRules([]);
    setPwOk(false);
    if (pw !== pw2) return setPwErr('New passwords do not match');
    changePw.mutate();
  };

  const reqs = useQuery({ queryKey: ['my-requests'], queryFn: api.myRequests });

  const leave = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } finally {
      qc.removeQueries({ queryKey: ME_KEY });
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Profile</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
        <CardContent>
          <form
            className="max-w-sm"
            onSubmit={(e) => {
              e.preventDefault();
              setNameMsg(null);
              saveName.mutate();
            }}
          >
            <Field label="Name">
              <input className={inputCls} required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Email">
              <input className={inputCls + ' bg-muted'} value={user.email} readOnly />
            </Field>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={saveName.isPending || name.trim() === user.name}>Save</Button>
              {nameMsg && <span className="text-sm text-muted-foreground">{nameMsg}</span>}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Change password</CardTitle></CardHeader>
        <CardContent>
          <form className="max-w-sm" onSubmit={submitPw}>
            <Field label="Current password">
              <input className={inputCls} type="password" autoComplete="current-password" required value={cur} onChange={(e) => setCur(e.target.value)} />
            </Field>
            <Field label="New password">
              <input className={inputCls} type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
            </Field>
            <Field label="Repeat new password">
              <input className={inputCls} type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} />
            </Field>
            {pwErr && <p className="mb-2 text-sm text-destructive" role="alert">{pwErr}</p>}
            {rules.length > 0 && (
              <ul className="mb-3 list-disc pl-5 text-sm text-muted-foreground">{rules.map((r) => <li key={r}>{r}</li>)}</ul>
            )}
            {pwOk && <p className="mb-3 text-sm text-green-700">Password changed. Other devices were signed out.</p>}
            <Button type="submit" disabled={changePw.isPending}>Change password</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">My projects</CardTitle></CardHeader>
        <CardContent>
          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No projects yet.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {projects.map((p) => (
                <li key={p.code}>{p.name} <span className="text-muted-foreground">- {p.client.name}</span></li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {(user.is_super_admin || user.admin_of.length > 0) && (
        <Card>
          <CardHeader><CardTitle className="text-base">Admin roles</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm">
              {user.is_super_admin && <li>Super-admin</li>}
              {user.admin_of.map((c) => <li key={c.code}>Project admin of {c.name}{c.client ? <span className="text-muted-foreground"> - {c.client.name}</span> : null}</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">My access requests</CardTitle></CardHeader>
        <CardContent>
          {reqs.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (reqs.data || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No requests.</p>
          ) : (
            <ul className="divide-y text-sm">
              {reqs.data!.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
                  <span className="font-medium">{r.project.name}</span>
                  <span className="text-muted-foreground">{r.project.client.name}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${pill[r.status] || ''}`}>{r.status}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{formatIst(r.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => leave(api.logout)}>Sign out</Button>
        <Button variant="outline" onClick={() => leave(api.logoutAll)}>Sign out on all devices</Button>
      </div>
    </div>
  );
}
