'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { track } from '@/lib/analytics';
import { signUp, signInWithGoogle } from '@/lib/auth';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { Turnstile, type TurnstileRef } from '@/components/ui/Turnstile';
import { contextCopy, useAuthContext } from '@/components/auth/context';
import { AuthDesk, GoogleMark, useLeave } from '@/components/desk/AuthDesk';

const needsCaptcha = () => !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.NODE_ENV !== 'development';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What the password still needs, in words; empty when it's good. */
function needs(pw: string) {
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) return 'Mix capitals and small letters.';
  if (!/\d/.test(pw)) return 'Add a number.';
  return '';
}

/*
 * Sign up: the same pill as log in. Email, then a password. No name field: the name is asked when
 * it's needed, and read from the first resume you drop.
 */
export default function SignupPage() {
  const info = useAuthContext();
  const copy = contextCopy(info);
  const router = useRouter();
  const { user, loading } = useAuth();
  const { leaving, leave } = useLeave();
  const [step, setStep] = useState<'email' | 'password'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<{ text: string; taken?: boolean } | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileRef>(null);

  // Already signed in: go where they were headed.
  useEffect(() => {
    if (!loading && user && !leaving) router.replace(info.redirect);
  }, [loading, user, info.redirect, router, leaving]);

  const loginHref = info.redirect === ROUTES.APP.DASHBOARD ? ROUTES.AUTH.LOGIN : `${ROUTES.AUTH.LOGIN}?redirect=${encodeURIComponent(info.redirect)}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (step === 'email') {
      if (!EMAIL.test(email.trim())) return setError({ text: 'That doesn’t look like an email yet.' });
      return setStep('password');
    }
    const need = needs(password);
    if (need) return setError({ text: need });
    if (needsCaptcha() && !token) return setError({ text: 'One moment: we’re checking you’re not a bot. Try again in a second.' });
    setBusy(true);
    try {
      await signUp(email.trim(), password, '', token);
      track('sign_up', { method: 'email' });
      leave(info.redirect);
    } catch (err) {
      const text = err instanceof Error ? err.message : 'We couldn’t make your account. Try again.';
      setError({ text, taken: /already exists/i.test(text) });
      turnstile.current?.reset();
      setToken(null);
      setBusy(false);
    }
  };

  const pill =
    step === 'email' ? (
      <>
        <input type="email" inputMode="email" autoComplete="email" placeholder="you@school.edu" aria-label="Email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} />
        <button type="submit" className="dk-btn">Continue</button>
      </>
    ) : (
      <>
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <button type="button" className="dk-auchip" onClick={() => { setStep('email'); setError(null); }} title="Change the email">
          {email.trim()}
        </button>
        <input type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Choose a password" aria-label="Password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} />
        <button type="button" className="dk-aushow" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
        <button type="submit" className="dk-btn" disabled={busy || leaving}>{busy ? 'Making it…' : <><span className="dk-hideP">Create account</span><span className="dk-showP">Create</span></>}</button>
      </>
    );

  return (
    <AuthDesk
      aux={{ href: loginHref, label: 'Log in' }}
      kicker={copy.kicker}
      title={copy.signup.title}
      lead={copy.signup.lead}
      onSubmit={submit}
      step={step}
      pill={pill}
      leaving={leaving}
      error={error && (
        <>
          {error.text}
          {error.taken && <> <Link href={loginHref}>Log in instead</Link></>}
        </>
      )}
      foot={
        <>
          {step === 'email' ? (
            <>
              <span className="dk-auor">or</span>
              <button type="button" className="dk-aug" disabled={googleBusy} onClick={() => { setGoogleBusy(true); signInWithGoogle(info.redirect); }}>
                <GoogleMark />
                {googleBusy ? 'Opening Google…' : 'Continue with Google'}
              </button>
              <span>Have an account? <Link href={loginHref}>Log in</Link></span>
            </>
          ) : (
            <span className={needs(password) ? '' : 'dk-ok'}>{password ? needs(password) || 'Good.' : 'At least 8 characters, with a capital and a number.'}</span>
          )}
          <Turnstile ref={turnstile} theme="light" onVerify={setToken} onError={() => setToken(null)} onExpire={() => setToken(null)} />
          <small>
            By making an account you agree to the <Link href={ROUTES.PUBLIC.TERMS}>Terms</Link> and <Link href={ROUTES.PUBLIC.PRIVACY}>Privacy Policy</Link>.
          </small>
        </>
      }
    />
  );
}
