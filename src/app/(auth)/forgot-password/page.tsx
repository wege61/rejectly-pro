'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { resetPassword } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';
import { Turnstile, type TurnstileRef } from '@/components/ui/Turnstile';
import { AuthDesk, AuthLegal } from '@/components/desk/AuthDesk';

const needsCaptcha = () => !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.NODE_ENV !== 'development';

/*
 * The API answers the same way whether or not the email has an account, so this
 * page does too: it never tells anyone which emails are registered.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileRef>(null);

  // The email typed on the log in page comes along.
  useEffect(() => {
    const typed = sessionStorage.getItem('rj-auth-email');
    if (typed) setEmail(typed);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (sent) return setSent(false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Type the email on your account.');
    if (needsCaptcha() && !token) return setError('One moment: we’re checking you’re not a bot. Try again in a second.');
    setBusy(true);
    try {
      await resetPassword(email.trim(), token);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t send the link. Try again.');
      turnstile.current?.reset();
      setToken(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthDesk
      aux={{ href: ROUTES.AUTH.LOGIN, label: 'Log in' }}
      title={sent ? ['Check your ', 'email', '.'] : ['A new ', 'password', '.']}
      lead={
        sent ? (
          <>If there’s an account for <b>{email.trim()}</b>, a link is on its way. It can take a minute; look in spam too.</>
        ) : (
          'Type the email on your account and we’ll send a link to choose a new one.'
        )
      }
      onSubmit={submit}
      step={sent ? 'sent' : 'email'}
      error={error}
      pill={
        sent ? (
          <>
            <span className="dk-tx"><b>Link sent.</b><small>Didn’t come? Send it again.</small></span>
            <button type="submit" className="dk-btn dk-two">Send it again</button>
          </>
        ) : (
          <>
            <input type="email" inputMode="email" autoComplete="email" placeholder="you@school.edu" aria-label="Email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
            <button type="submit" className="dk-btn" disabled={busy}>{busy ? 'Sending…' : 'Send the link'}</button>
          </>
        )
      }
      foot={
        <>
          <span>Remembered it? <Link href={ROUTES.AUTH.LOGIN}>Log in</Link></span>
          {!sent && <Turnstile ref={turnstile} theme="light" onVerify={setToken} onError={() => setToken(null)} onExpire={() => setToken(null)} />}
          <AuthLegal />
        </>
      }
    />
  );
}
