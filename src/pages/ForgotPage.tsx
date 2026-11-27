import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell, { Field, inputCls } from '@/components/AuthShell';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';

export default function ForgotPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.forgot(email.trim());
    } catch {
      /* same message either way: never reveal whether the email exists */
    }
    setBusy(false);
    setSent(true);
  };

  return (
    <AuthShell title="Forgot password">
      {sent ? (
        <p className="text-sm">If this email has an account, a reset link is on its way.</p>
      ) : (
        <form onSubmit={submit}>
          <Field label="Email">
            <input className={inputCls} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</Button>
        </form>
      )}
      <div className="mt-4 text-sm">
        <Link to="/login" className="text-primary hover:underline">Back to sign in</Link>
      </div>
    </AuthShell>
  );
}
