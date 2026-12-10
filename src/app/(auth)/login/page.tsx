'use client';

import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, signInWithGoogle } from '@/lib/auth';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { Turnstile, type TurnstileRef } from '@/components/ui/Turnstile';
import { contextCopy, useAuthContext } from '@/components/auth/context';
import { AuthDesk, AuthLegal, GoogleMark, useLeave } from '@/components/desk/AuthDesk';

const needsCaptcha = () => !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && process.env.NODE_ENV !== 'development';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Log in: the email goes in the pill, then the password appears in the same pill. */
function LogIn() {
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
  const [error, setError] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const turnstile = useRef<TurnstileRef>(null);

  useEffect(() => {
    if (!loading && user && !leaving) router.replace(info.redirect);
  }, [loading, user, info.redirect, router, leaving]);

  const signupHref = info.redirect === ROUTES.APP.DASHBOARD ? ROUTES.AUTH.SIGNUP : `${ROUTES.AUTH.SIGNUP}?redirect=${encodeURIComponent(info.redirect)}`;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (step === 'email') {
      if (!EMAIL.test(email.trim())) return setError('That doesn’t look like an email yet.');
      return setStep('password');
    }
    if (!password) return setError('Type your password.');
    if (needsCaptcha() && !token) return setError('One moment: we’re checking you’re not a bot. Try again in a second.');
    setBusy(true);
    try {
      await signIn(email.trim(), password, token);
      leave(info.redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t log you in. Try again.');
      turnstile.current?.reset();
      setToken(null);
      setBusy(false);
    }
  };

  const pill =
    step === 'email' ? (
      <>
        <input type="email" inputMode="email" autoComplete="username" placeholder="you@school.edu" aria-label="Email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} />
        <button type="submit" className="dk-btn">Continue</button>
      </>
    ) : (
      <>
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <button type="button" className="dk-auchip" onClick={() => { setStep('email'); setPassword(''); setError(''); }} title="Change the email">
          {email.trim()}
        </button>
        <input type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Password" aria-label="Password" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} />
        <button type="button" className="dk-aushow" onClick={() => setShow(!show)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
        <button type="submit" className="dk-btn" disabled={busy || leaving}>{busy ? 'Logging in…' : copy.login.button}</button>
      </>
    );

  return (
    <AuthDesk
      aux={{ href: signupHref, label: 'Create an account' }}
      kicker={info.kind === 'direct' ? undefined : copy.kicker}
      title={copy.login.title}
      lead={copy.login.lead}
      onSubmit={submit}
      step={step}
      pill={pill}
      error={error}
      leaving={leaving}
      foot={
        <>
          {step === 'email' ? (
            <>
              <span className="dk-auor">or</span>
              <button type="button" className="dk-aug" disabled={googleBusy} onClick={() => { setGoogleBusy(true); signInWithGoogle(info.redirect); }}>
                <GoogleMark />
                {googleBusy ? 'Opening Google…' : 'Continue with Google'}
              </button>
              <span>New here? <Link href={signupHref}>Create a free account</Link></span>
            </>
          ) : (
            <span>Forgot it? <Link href={ROUTES.AUTH.FORGOT_PASSWORD} onClick={() => sessionStorage.setItem('rj-auth-email', email.trim())}>We’ll email you a link</Link></span>
          )}
          <Turnstile ref={turnstile} theme="light" onVerify={setToken} onError={() => setToken(null)} onExpire={() => setToken(null)} />
          <AuthLegal />
        </>
      }
    />
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LogIn />
    </Suspense>
  );
}
