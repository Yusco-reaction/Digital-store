import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { useMarketplace } from '../context/MarketplaceContext';
import { sanitizeInternalRedirectPath, validateStrongPassword } from '../utils/security';

export function AuthPage() {
  const {
    currentPath,
    navigate,
    user,
    signIn,
    signUp,
    resendConfirmationEmail,
    signInWithGoogle,
    sendPasswordReset,
    passwordRecoveryMode,
    completePasswordRecovery,
    authCallbackError,
    clearAuthCallbackError,
    supabaseConfigError,
  } = useMarketplace();

  const params = useMemo(() => {
    const q = currentPath.includes('?') ? currentPath.split('?')[1] : '';
    return new URLSearchParams(q);
  }, [currentPath]);

  const initialMode = params.get('mode') === 'signup' ? 'signup' : 'signin';
  const nextPath = sanitizeInternalRedirectPath(params.get('next'), '/profile');

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [canResendVerification, setCanResendVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && !passwordRecoveryMode) {
      navigate(nextPath);
    }
  }, [user, passwordRecoveryMode, navigate, nextPath]);

  const displayedError = error || authCallbackError || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthCallbackError();
    setInfoMessage('');
    setCanResendVerification(false);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup') {
      const strength = validateStrongPassword(password);
      if (!strength.valid) {
        setError(strength.error || 'Use a stronger password.');
        return;
      }
      if (name.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
    } else if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const res = await signIn(email.trim(), password);
        if (!res.valid) {
          const msg = res.error || 'Sign in failed.';
          setError(msg);
          if (msg.toLowerCase().includes('confirm')) {
            setCanResendVerification(true);
          }
          return;
        }
        navigate(nextPath);
      } else {
        const res = await signUp({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        if (!res.valid) {
          setError(res.error || 'Account creation failed.');
          return;
        }
        if (res.needsConfirmation) {
          setInfoMessage(
            'Account created! Check your email inbox and click the verification link before signing in.'
          );
          setCanResendVerification(true);
          setMode('signin');
          return;
        }
        navigate(nextPath);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    clearAuthCallbackError();
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const res = await resendConfirmationEmail(email);
      if (!res.valid && res.error) {
        setError(res.error);
      } else if (res.valid) {
        setInfoMessage('A fresh verification link was sent to your email.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    clearAuthCallbackError();
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (!res.valid && res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    clearAuthCallbackError();
    setError('');
    setInfoMessage('');
    const res = await sendPasswordReset(email);
    if (!res.valid && res.error) {
      setError(res.error);
    } else if (res.valid) {
      setInfoMessage('Password reset instructions sent if an account matches that email.');
    }
  };

  const handleCompleteRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    const strength = validateStrongPassword(newRecoveryPassword);
    if (!strength.valid) {
      setError(strength.error || 'Use a stronger password.');
      return;
    }
    if (newRecoveryPassword !== confirmRecoveryPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await completePasswordRecovery(newRecoveryPassword);
      if (!res.valid && res.error) {
        setError(res.error);
        return;
      }
      navigate(nextPath);
    } finally {
      setSubmitting(false);
    }
  };

  if (passwordRecoveryMode) {
    return (
      <main className="min-h-[calc(100vh-14rem)] flex flex-col items-center justify-center px-4 py-12">
        <div className="mb-6">
          <BrandLogo size="lg" />
        </div>

        <div className="w-full max-w-md bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
          <div>
            <h1 className="text-lg font-bold text-[#21252C] dark:text-white">Set New Password</h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Enter your new password below to finish resetting your Ibnstore account.
            </p>
          </div>

          <form onSubmit={handleCompleteRecovery} className="space-y-4">
            <div>
              <label
                htmlFor="recovery-new-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                New Password
              </label>
              <input
                id="recovery-new-password"
                type="password"
                value={newRecoveryPassword}
                onChange={(e) => setNewRecoveryPassword(e.target.value)}
                placeholder="At least 8 characters (letters + numbers)"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            <div>
              <label
                htmlFor="recovery-confirm-password"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Confirm New Password
              </label>
              <input
                id="recovery-confirm-password"
                type="password"
                value={confirmRecoveryPassword}
                onChange={(e) => setConfirmRecoveryPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>

            {displayedError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {displayedError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-14rem)] flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-6">
        <BrandLogo size="lg" />
      </div>

      <div className="w-full max-w-md bg-white dark:bg-[#151B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-sm space-y-5">
        {supabaseConfigError && (
          <div
            role="status"
            className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300"
          >
            {supabaseConfigError}
          </div>
        )}

        {/* Segmented Sign In / Sign Up Switch */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              clearAuthCallbackError();
              setError('');
              setInfoMessage('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'signin'
                ? 'bg-[#7A1424] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              clearAuthCallbackError();
              setError('');
              setInfoMessage('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-[#7A1424] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#21252C] dark:hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleContinue}
          className="w-full py-2.5 px-4 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-[#21252C] dark:text-white inline-flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.5 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="relative flex items-center justify-center">
          <div className="h-px bg-slate-200 dark:bg-slate-800 w-full" />
          <span className="px-3 text-xs text-slate-400 bg-white dark:bg-[#151B26] whitespace-nowrap">
            or continue with email
          </span>
          <div className="h-px bg-slate-200 dark:bg-slate-800 w-full" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Amani Juma"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-11 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-[#21252C] dark:text-white focus:outline-none focus:border-[#7A1424] dark:focus:border-[#F8951E]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {displayedError && displayedError !== supabaseConfigError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {displayedError}
            </p>
          )}

          {infoMessage && (
            <p role="status" className="text-xs text-emerald-700 dark:text-emerald-400">
              {infoMessage}
            </p>
          )}

          {canResendVerification && email.includes('@') && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleResendVerification}
              className="w-full py-2 px-3 rounded-xl border border-[#7A1424]/30 dark:border-[#F8951E]/40 text-xs font-semibold text-[#7A1424] dark:text-[#F8951E] hover:bg-[#7A1424]/5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              Resend Verification Email
            </button>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-[10px] bg-[#7A1424] hover:bg-[#5E0E1B] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? mode === 'signin'
                ? 'Signing In...'
                : 'Creating Account...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        {mode === 'signin' && (
          <div className="text-center">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#7A1424] dark:hover:text-[#F8951E] cursor-pointer"
            >
              Forgot your password?
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
