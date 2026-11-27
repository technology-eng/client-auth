import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { inputCls } from '@/components/AuthShell';
import { api, errBody } from '@/services/api';

export default function RequestAccessDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['requestable'], queryFn: api.requestable });
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const send = useMutation({
    mutationFn: () => api.requestAccess(code, note.trim()),
    onSuccess: () => {
      setDone(true);
      qc.invalidateQueries({ queryKey: ['my-requests'] });
      qc.invalidateQueries({ queryKey: ['requestable'] });
    },
    onError: (e) => {
      const c = errBody(e).error;
      if (c === 'already_requested') setError('You already have a pending request for this project.');
      else if (c === 'already_has_access') setError('You already have access to this project.');
      else setError('Could not send the request. Please try again.');
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    send.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-lg border bg-card p-6 shadow-lg">
        <h2 className="mb-4 text-lg font-semibold">Request access</h2>
        {done ? (
          <>
            <p className="text-sm">Request sent. An admin will review it.</p>
            <div className="mt-4 flex justify-end"><Button onClick={onClose}>Close</Button></div>
          </>
        ) : (
          <form onSubmit={submit}>
            <label className="mb-3 block text-sm">
              <span className="mb-1 block font-medium">Project</span>
              <select className={inputCls} required value={code} onChange={(e) => setCode(e.target.value)}>
                <option value="">Select a project</option>
                {(list.data || []).map((p) => (
                  <option key={p.code} value={p.code}>{p.client.name} - {p.name}</option>
                ))}
              </select>
              {list.isSuccess && list.data.length === 0 && (
                <span className="mt-1 block text-xs text-muted-foreground">No projects available to request.</span>
              )}
            </label>
            <label className="mb-3 block text-sm">
              <span className="mb-1 block font-medium">Note (optional)</span>
              <textarea className={inputCls + ' h-20 py-2'} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            {error && <p className="mb-3 text-sm text-destructive" role="alert">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={!code || send.isPending}>{send.isPending ? 'Sending…' : 'Send request'}</Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
