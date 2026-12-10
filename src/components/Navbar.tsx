import type { User } from 'firebase/auth';
import type { PosterProfile, TaskerProfileCloud, UserRole } from '../types/marketplace';

interface NavbarProps {
  firebaseUser: User | null;
  posterProfile: PosterProfile | null;
  taskerProfile: TaskerProfileCloud | null;
  activeRole: UserRole;
  onPostTaskClick: () => void;
  onEarnMoneyClick: () => void;
  onOpenProfileWorkspace: () => void;
}

export default function Navbar({
  firebaseUser,
  posterProfile,
  taskerProfile,
  activeRole,
  onPostTaskClick,
  onEarnMoneyClick,
  onOpenProfileWorkspace,
}: NavbarProps) {
  const isSignedIn = Boolean(firebaseUser && (posterProfile || taskerProfile));
  const activeName =
    activeRole === 'tasker'
      ? taskerProfile?.displayName || posterProfile?.displayName
      : posterProfile?.displayName || taskerProfile?.displayName;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-5 h-[68px] flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#"
          className="text-xl font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
        >
          Task Me
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#marketplace"
            className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Browse tasks
          </a>
          <a
            href="#task-map"
            className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Task map
          </a>
          <button
            type="button"
            onClick={onEarnMoneyClick}
            className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Earn money
          </button>
          {isSignedIn ? (
            <button
              type="button"
              onClick={onOpenProfileWorkspace}
              className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-semibold text-slate-900"
            >
              {activeName ? `${activeName} · Profile` : 'My profile'}
            </button>
          ) : (
            <a
              href="#how-it-works"
              className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
          )}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPostTaskClick}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Post a task
          </button>
        </div>
      </div>
    </header>
  );
}
