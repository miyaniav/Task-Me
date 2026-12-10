import { useEffect, useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { Briefcase, Check, ClipboardList, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { savePosterProfile, saveTaskerProfile } from '../services/taskMeCloud';
import type {
  PosterProfile,
  TaskerProfileCloud,
  UserLocation,
  UserRole,
} from '../types/marketplace';

interface RoleAuthModalProps {
  mode: UserRole | null;
  firebaseUser: User | null;
  posterProfile: PosterProfile | null;
  taskerProfile: TaskerProfileCloud | null;
  userLocation: UserLocation;
  onSwitchMode: (nextMode: UserRole) => void;
  onClose: () => void;
  onPosterReady: (profile: PosterProfile) => void;
  onTaskerReady: (profile: TaskerProfileCloud) => void;
}

const DEFAULT_SKILL_PRESETS = [
  'Furniture assembly',
  'Home cleaning',
  'Movers',
  'Handyperson',
  'Deliveries',
  'Gardening & landscaping',
  'Painting',
];

export default function RoleAuthModal({
  mode,
  firebaseUser,
  posterProfile,
  taskerProfile,
  userLocation,
  onSwitchMode,
  onClose,
  onPosterReady,
  onTaskerReady,
}: RoleAuthModalProps) {
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Poster onboarding form
  const [posterName, setPosterName] = useState('');
  const [posterNeighborhood, setPosterNeighborhood] = useState(userLocation.label);
  const [posterBio, setPosterBio] = useState('');

  // Tasker onboarding form
  const [taskerName, setTaskerName] = useState('');
  const [taskerHeadline, setTaskerHeadline] = useState('Reliable Local Handyperson & Mover');
  const [taskerNeighborhood, setTaskerNeighborhood] = useState(userLocation.label);
  const [taskerRate, setTaskerRate] = useState('65');
  const [taskerBio, setTaskerBio] = useState('');
  const [taskerSkills, setTaskerSkills] = useState<string[]>([
    'Furniture assembly',
    'Handyperson',
  ]);
  const [idVerified, setIdVerified] = useState(true);
  const [insured, setInsured] = useState(false);

  useEffect(() => {
    if (!mode) return;
    setAuthError(null);
    if (firebaseUser) {
      setPosterName((prev) => prev || firebaseUser.displayName || 'Task Me Poster');
      setTaskerName((prev) => prev || firebaseUser.displayName || 'Task Me Pro');
    }
    setPosterNeighborhood(userLocation.label);
    setTaskerNeighborhood(userLocation.label);
  }, [mode, firebaseUser, userLocation.label]);

  if (!mode) return null;

  const isPosterMode = mode === 'poster';
  const needsOnboarding =
    Boolean(firebaseUser) &&
    ((isPosterMode && !posterProfile) || (!isPosterMode && !taskerProfile));

  const formatAuthError = (err: unknown): string => {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';

    switch (code) {
      case 'auth/internal-error':
        return 'Google Sign-In failed with auth/internal-error. Firebase Authentication on this project currently enforces App Check (401 on Identity Toolkit) while recaptchaSiteKey is empty in firebase-applet-config.json. In the Firebase Console under Build → App Check → APIs → Authentication, click Unenforce (or register this web app with reCAPTCHA v3 and populate recaptchaSiteKey), or open the app in a standalone browser tab if third-party cookies are blocked.';
      case 'auth/popup-blocked':
        return 'Your browser blocked the Google sign-in popup. Allow popups for this page and try again.';
      case 'auth/popup-closed-by-user':
        return 'The Google sign-in popup was closed before completing login. Click Continue with Google to try again.';
      case 'auth/cancelled-popup-request':
        return 'Another sign-in window is already open. Complete sign-in there or try again.';
      case 'auth/unauthorized-domain':
        return `This domain (${window.location.hostname}) is not in Firebase Authentication → Settings → Authorized domains.`;
      case 'auth/web-storage-unsupported':
        return 'Browser storage or third-party cookies are blocked in this embedded frame. Open the app in a new tab or enable cookies to sign in.';
      default:
        return err instanceof Error
          ? err.message
          : 'Unable to complete Google sign-in. Please allow popups and try again.';
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      // Auth state listener in App will fetch profiles; if existing, App or onboarding proceeds
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleCreatePosterProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setAuthError(null);
    setIsSavingProfile(true);
    try {
      const saved = await savePosterProfile(
        firebaseUser.uid,
        {
          displayName: posterName.trim() || firebaseUser.displayName || 'Task Me Poster',
          neighborhood: posterNeighborhood.trim() || userLocation.label,
          bio:
            posterBio.trim() ||
            'Friendly local neighbor looking for reliable help around the house.',
          photoUrl: firebaseUser.photoURL || '',
        },
        true
      );
      onPosterReady(saved);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to create Poster profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCreateTaskerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setAuthError(null);
    setIsSavingProfile(true);
    try {
      const saved = await saveTaskerProfile(
        firebaseUser.uid,
        {
          displayName: taskerName.trim() || firebaseUser.displayName || 'Task Me Pro',
          headline: taskerHeadline.trim() || 'Local Task Specialist',
          neighborhood: taskerNeighborhood.trim() || userLocation.label,
          bio:
            taskerBio.trim() ||
            'Experienced, punctual Tasker bringing my own tools and high attention to detail.',
          skills: taskerSkills.length > 0 ? taskerSkills : ['Handyperson'],
          hourlyRate: Math.max(15, Number(taskerRate) || 55),
          idVerified,
          insured,
          photoUrl: firebaseUser.photoURL || '',
        },
        true
      );
      onTaskerReady(saved);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to create Tasker profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const toggleSkill = (skill: string) => {
    setTaskerSkills((prev) =>
      prev.includes(skill)
        ? prev.filter((s) => s !== skill)
        : prev.length < 10
        ? [...prev, skill]
        : prev
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-auth-heading"
        className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Top Portal Accent Banner */}
        <div
          className={`px-6 py-5 border-b ${
            isPosterMode
              ? 'bg-blue-50/70 border-blue-100'
              : 'bg-slate-950 text-white border-slate-800'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isPosterMode
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/10 text-blue-400 border border-white/15'
                }`}
              >
                {isPosterMode ? (
                  <ClipboardList className="w-5 h-5" />
                ) : (
                  <Briefcase className="w-5 h-5" />
                )}
              </div>
              <div>
                <p
                  className={`text-xs font-semibold ${
                    isPosterMode ? 'text-blue-700' : 'text-blue-300'
                  }`}
                >
                  {isPosterMode ? 'Task Me · Poster Portal' : 'Task Me · Tasker Portal'}
                </p>
                <h3
                  id="role-auth-heading"
                  className={`text-xl font-extrabold mt-0.5 ${
                    isPosterMode ? 'text-slate-950' : 'text-white'
                  }`}
                >
                  {needsOnboarding
                    ? isPosterMode
                      ? 'Complete your Poster profile'
                      : 'Set up your Tasker profile'
                    : isPosterMode
                    ? 'Sign in to post a task'
                    : 'Sign in to earn as a Tasker'}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close login portal"
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isPosterMode
                  ? 'text-slate-500 hover:text-slate-950 hover:bg-blue-100/60'
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Portal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {authError && (
            <div className="border border-red-200 bg-red-50 text-red-800 text-xs rounded-lg px-3.5 py-2.5">
              {authError}
            </div>
          )}

          {/* Step 1: Firebase Google Sign-In */}
          {!firebaseUser && (
            <div className="space-y-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                {isPosterMode
                  ? 'Post jobs on the Task Me map, negotiate directly with local Taskers, and lock payments safely in escrow.'
                  : 'Unlock live neighborhood tasks, submit competitive offers, and build your verified public Tasker profile.'}
              </p>

              <ul className="space-y-2.5 text-sm text-slate-700">
                {isPosterMode ? (
                  <>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Dedicated Poster dashboard &amp; escrow ledger</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Funds held securely until you click Mark as Complete</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Compare verified Tasker profiles and reviews</span>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Public Tasker profile with skills, rate, and badges</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Direct negotiation chat with local Posters</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Protected escrow payouts upon job completion</span>
                    </li>
                  </>
                )}
              </ul>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className={`w-full py-3 px-4 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 ${
                  isPosterMode
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-slate-950 hover:bg-slate-800 text-white'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                {isSigningIn
                  ? 'Signing in with Google...'
                  : isPosterMode
                  ? 'Continue with Google as a Poster'
                  : 'Continue with Google as a Tasker'}
              </button>
            </div>
          )}

          {/* Step 2A: Poster Profile Onboarding */}
          {needsOnboarding && isPosterMode && (
            <form onSubmit={handleCreatePosterProfile} className="space-y-4">
              <p className="text-xs text-slate-600">
                Signed in as <span className="font-semibold text-slate-900">{firebaseUser?.email}</span>.
                Save your Poster profile to publish tasks.
              </p>
              <div>
                <label htmlFor="onboard-poster-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Display Name
                </label>
                <input
                  id="onboard-poster-name"
                  type="text"
                  required
                  value={posterName}
                  onChange={(e) => setPosterName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label htmlFor="onboard-poster-area" className="block text-xs font-semibold text-slate-700 mb-1">
                  Home Neighborhood
                </label>
                <input
                  id="onboard-poster-area"
                  type="text"
                  required
                  value={posterNeighborhood}
                  onChange={(e) => setPosterNeighborhood(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label htmlFor="onboard-poster-bio" className="block text-xs font-semibold text-slate-700 mb-1">
                  About You (Optional)
                </label>
                <textarea
                  id="onboard-poster-bio"
                  rows={2}
                  value={posterBio}
                  onChange={(e) => setPosterBio(e.target.value)}
                  placeholder="Share parking instructions or household preferences for Taskers..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="submit"
                disabled={isSavingProfile}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSavingProfile ? 'Saving Poster Profile...' : 'Save Poster Profile & Continue'}
              </button>
            </form>
          )}

          {/* Step 2B: Tasker Profile Onboarding */}
          {needsOnboarding && !isPosterMode && (
            <form onSubmit={handleCreateTaskerProfile} className="space-y-4">
              <p className="text-xs text-slate-600">
                Signed in as <span className="font-semibold text-slate-900">{firebaseUser?.email}</span>.
                Set up your public Tasker profile to apply for tasks.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="onboard-tasker-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tasker Display Name
                  </label>
                  <input
                    id="onboard-tasker-name"
                    type="text"
                    required
                    value={taskerName}
                    onChange={(e) => setTaskerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="onboard-tasker-rate" className="block text-xs font-semibold text-slate-700 mb-1">
                    Hourly Rate ($ USD)
                  </label>
                  <input
                    id="onboard-tasker-rate"
                    type="number"
                    min="15"
                    max="5000"
                    required
                    value={taskerRate}
                    onChange={(e) => setTaskerRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="onboard-tasker-headline" className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialty Headline
                  </label>
                  <input
                    id="onboard-tasker-headline"
                    type="text"
                    required
                    value={taskerHeadline}
                    onChange={(e) => setTaskerHeadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="onboard-tasker-area" className="block text-xs font-semibold text-slate-700 mb-1">
                    Service Neighborhood
                  </label>
                  <input
                    id="onboard-tasker-area"
                    type="text"
                    required
                    value={taskerNeighborhood}
                    onChange={(e) => setTaskerNeighborhood(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Skills ({taskerSkills.length}/10)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {DEFAULT_SKILL_PRESETS.map((skill) => {
                    const active = taskerSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="onboard-tasker-bio" className="block text-xs font-semibold text-slate-700 mb-1">
                  Experience &amp; Tools Bio
                </label>
                <textarea
                  id="onboard-tasker-bio"
                  rows={2}
                  value={taskerBio}
                  onChange={(e) => setTaskerBio(e.target.value)}
                  placeholder="Share your tools, vehicle, or years of experience..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <span>Identity Verified</span>
                  <input
                    type="checkbox"
                    checked={idVerified}
                    onChange={(e) => setIdVerified(e.target.checked)}
                    className="accent-blue-600 w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <span>Liability Insured</span>
                  <input
                    type="checkbox"
                    checked={insured}
                    onChange={(e) => setInsured(e.target.checked)}
                    className="accent-blue-600 w-4 h-4"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={isSavingProfile}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSavingProfile ? 'Creating Tasker Profile...' : 'Save Tasker Profile & Start'}
              </button>
            </form>
          )}

          {/* Switch between Poster and Tasker Portals */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              {isPosterMode
                ? 'Want to earn money completing jobs?'
                : 'Looking to hire someone for a task?'}
            </span>
            <button
              type="button"
              onClick={() => onSwitchMode(isPosterMode ? 'tasker' : 'poster')}
              className="font-semibold text-blue-600 hover:underline cursor-pointer whitespace-nowrap"
            >
              {isPosterMode ? 'Switch to Tasker Login →' : 'Switch to Poster Login →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
