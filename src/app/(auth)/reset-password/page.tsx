'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { ROUTES } from '@/lib/constants';
import { AuthDesk, AuthLegal, useLeave } from '@/components/desk/AuthDesk';

/** What the password still needs, in words; empty when it's good. */
function needs(pw: string) {
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) return 'Mix capitals and small letters.';
  if (!/\d/.test(pw)) return 'Add a number.';
  return '';
}

/* Reached from the reset email (via /auth/callback), which signs the visitor in for this one step. */
export default function ResetPasswordPage() {
  const { leaving, leave } = useLeave();
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; expired?: boolean } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const need = needs(password);
    if (need) return setError({ text: need });
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setBusy(false);
        return setError({ text: 'This link has expired or was already used.', expired: true });
      }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      leave(ROUTES.APP.DASHBOARD);
    } catch (err) {
      setError({ text: err instanceof Error ? err.message : 'We couldn’t save the password. Try again.' });
      setBusy(false);
    }
  };

  return (
    <AuthDesk
      title={['Choose a new ', 'password', '.']}
      lead="A short sentence is easy to remember and hard to guess."
      onSubmit={submit}
      leaving={leaving}
      error={error && (
        <>
          {error.text}
          {error.expired && <> <Link href={ROUTES.AUTH.FORGOT_PASSWORD}>Send a new link</Link></>}
        </>
      )}
      pill={
        <>
          <input type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="New password" aria-label="New password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} />
          <button type="button" className="dk-aushow" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
          <button type="submit" className="dk-btn" disabled={busy || leaving}>{busy ? 'Saving…' : 'Save it'}</button>
        </>
      }
      foot={
        <>
          <span>{password ? needs(password) || 'Good.' : 'At least 8 characters, with a capital and a number.'}</span>
          <AuthLegal />
        </>
      }
    />
  );
}
