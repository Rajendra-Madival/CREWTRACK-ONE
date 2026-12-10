import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  createUserWithEmailAndPassword,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { ChevronDown, ChevronUp, Layers, LogOut } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { createTeamWorkspace, joinTeamByInviteCode } from '../services/workspaceService';
import { CURRENCY_META, SPECIALTY_SUGGESTIONS, type CurrencyCode } from '../types/tracker';
import { BrandLogo } from './BrandLogo';
import { DropdownWithCustom } from './DropdownWithCustom';
import { LandingPage } from './LandingPage';

interface AuthGateProps {
  user: User | null;
  authLoading: boolean;
  workspaceError?: string;
  intendedPath?: string;
  onNavigate?: (to: string) => void;
  onTeamReady: (teamId: string) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  user,
  authLoading,
  workspaceError = '',
  intendedPath = '',
  onNavigate,
  onTeamReady,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [teamName, setTeamName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [specialty, setSpecialty] = useState('Full-Stack');
  const [inviteCode, setInviteCode] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleEmailAuth = async (email: string, password: string, mode: 'login' | 'signup') => {
    setAuthError('');
    setSigningIn(true);
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
        return;
      }

      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      const code =
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        typeof (err as { code?: unknown }).code === 'string'
          ? (err as { code: string }).code
          : '';

      const msg =
        code === 'auth/email-already-in-use'
          ? 'That email is already registered. Use Sign in instead.'
          : code === 'auth/invalid-credential'
            ? 'The email or password is incorrect.'
            : code === 'auth/weak-password'
              ? 'Use a password with at least 6 characters.'
              : code === 'auth/user-disabled'
                ? 'This account has been disabled.'
                : err instanceof Error
                  ? err.message
                  : 'Unable to complete email sign-in.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInAnonymously(auth);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to continue without an account.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        typeof (err as { code?: unknown }).code === 'string'
          ? (err as { code: string }).code
          : '';

      const msg =
        code === 'auth/configuration-not-found'
          ? 'Google sign-in is not configured. In Firebase Console, enable Authentication, add Google as a sign-in provider, and add this site to Authorized domains.'
          : code === 'auth/unauthorized-domain'
            ? 'This local or deployed domain is not authorized. Add it in Firebase Authentication > Settings > Authorized domains.'
            : code === 'auth/popup-blocked'
              ? 'The sign-in popup was blocked. Allow popups for this site and try again.'
              : err instanceof Error
                ? err.message
                : 'Unable to complete Google sign-in.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleWorkspaceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError('');
    setSubmitting(true);
    try {
      if (mode === 'create') {
        if (!teamName.trim()) {
          throw new Error('Please enter a team workspace name.');
        }
        const teamId = await createTeamWorkspace(user, {
          name: teamName,
          currency,
          specialty,
        });
        onTeamReady(teamId);
      } else {
        if (!inviteCode.trim()) {
          throw new Error('Please enter the invite code shared by your teammate.');
        }
        const { teamId } = await joinTeamByInviteCode(user, {
          inviteCode,
          specialty,
        });
        onTeamReady(teamId);
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      let msg = raw || 'Could not set up team workspace.';
      if (
        raw.includes('Missing or insufficient permissions') ||
        raw.includes('PERMISSION_DENIED') ||
        raw.includes('permission-denied')
      ) {
        msg =
          'The workspace is blocked by live Firebase rules. Sign in to Firebase CLI, then deploy the updated rules with: npm run deploy:rules';
      }
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F5F4] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-stone-200/80 rounded-2xl p-8 space-y-4">
          <div className="h-5 w-32 bg-stone-200 rounded animate-pulse" />
          <div className="h-8 w-64 bg-stone-100 rounded animate-pulse" />
          <div className="h-10 w-full bg-stone-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingPage
        signingIn={signingIn}
        authError={authError}
        intendedPath={intendedPath}
        onNavigate={onNavigate}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailAuth={handleEmailAuth}
        onAnonymousSignIn={handleAnonymousSignIn}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F4] flex flex-col">
      <header className="w-full border-b border-stone-200/70 bg-white/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <BrandLogo size="md" />
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-sm text-stone-600 truncate max-w-[220px]">
              {user.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>



      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 text-stone-900 mb-2">
            <Layers className="w-5 h-5 text-[#F25C2A] shrink-0" />
            <h1 className="text-xl font-bold tracking-tight">Set up your squad workspace</h1>
          </div>
          <p className="text-sm text-stone-600 mb-6">
            Just enter a team name to start, or paste an invite code from a teammate.
          </p>

          {workspaceError && (
            <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {workspaceError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setFormError('');
              }}
              className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[40px] ${
                mode === 'create'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Create Team
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('join');
                setFormError('');
              }}
              className={`py-2 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer min-h-[40px] ${
                mode === 'join'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Join with Code
            </button>
          </div>

          <form onSubmit={handleWorkspaceSubmit} className="space-y-4">
            {mode === 'create' ? (
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1.5">
                  Team Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="e.g. ByteBuilders Squad"
                  className="w-full px-3.5 py-2 text-sm text-stone-900 bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 min-h-[42px]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1.5">
                  Team Invite Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="CREW-XXXXXX"
                  className="w-full px-3.5 py-2 text-sm font-mono uppercase text-stone-900 bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 min-h-[42px]"
                />
              </div>
            )}

            <div>
              <button
                type="button"
                aria-expanded={showOptions}
                onClick={() => setShowOptions((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-medium text-stone-600 bg-stone-50 hover:bg-stone-100 border border-stone-200/80 rounded-xl transition-colors cursor-pointer min-h-[40px]"
              >
                <span>
                  {mode === 'create'
                    ? `Optional: Role (${specialty}) & Currency (${currency})`
                    : `Optional: Your Role (${specialty})`}
                </span>
                {showOptions ? (
                  <ChevronUp className="w-4 h-4 text-stone-500 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" />
                )}
              </button>

              {showOptions && (
                <div className="mt-3 space-y-3 pt-1">
                  {mode === 'create' && (
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1.5">
                        Default Fee Currency
                      </label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                        className="w-full px-3.5 py-2 text-sm text-stone-900 bg-white border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-stone-900 min-h-[40px]"
                      >
                        {Object.entries(CURRENCY_META).map(([code, meta]) => (
                          <option key={code} value={code}>
                            {meta.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <DropdownWithCustom
                    label="Your Primary Role / Specialty"
                    value={specialty}
                    options={SPECIALTY_SUGGESTIONS}
                    onChange={setSpecialty}
                    maxLength={80}
                    placeholder="Enter custom specialty..."
                  />
                </div>
              )}
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#F25C2A] hover:bg-[#e05222] rounded-xl disabled:opacity-60 transition-colors cursor-pointer min-h-[46px]"
            >
              {submitting
                ? mode === 'create'
                  ? 'Creating workspace...'
                  : 'Joining team...'
                : mode === 'create'
                  ? 'Create & Enter'
                  : 'Join Team'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
