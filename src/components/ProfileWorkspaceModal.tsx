import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { savePosterProfile, saveTaskerProfile } from '../services/taskMeCloud';
import type {
  PosterProfile,
  TaskItem,
  TaskerProfileCloud,
  UserRole,
} from '../types/marketplace';

interface ProfileWorkspaceModalProps {
  isOpen: boolean;
  firebaseUser: User | null;
  posterProfile: PosterProfile | null;
  taskerProfile: TaskerProfileCloud | null;
  activeRole: UserRole;
  tasks: TaskItem[];
  onClose: () => void;
  onChangeRole: (role: UserRole) => void;
  onActivateOtherRole: (role: UserRole) => void;
  onUpdatePosterProfile: (profile: PosterProfile) => void;
  onUpdateTaskerProfile: (profile: TaskerProfileCloud) => void;
  onOpenTaskDetail: (taskId: string) => void;
  onMarkComplete: (taskId: string) => void;
  onSignOut: () => void;
}

export default function ProfileWorkspaceModal({
  isOpen,
  firebaseUser,
  posterProfile,
  taskerProfile,
  activeRole,
  tasks,
  onClose,
  onChangeRole,
  onActivateOtherRole,
  onUpdatePosterProfile,
  onUpdateTaskerProfile,
  onOpenTaskDetail,
  onMarkComplete,
  onSignOut,
}: ProfileWorkspaceModalProps) {
  const [posterName, setPosterName] = useState('');
  const [posterArea, setPosterArea] = useState('');
  const [posterBio, setPosterBio] = useState('');

  const [taskerName, setTaskerName] = useState('');
  const [taskerHeadline, setTaskerHeadline] = useState('');
  const [taskerArea, setTaskerArea] = useState('');
  const [taskerRate, setTaskerRate] = useState('65');
  const [taskerBio, setTaskerBio] = useState('');
  const [taskerSkills, setTaskerSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [idVerified, setIdVerified] = useState(false);
  const [insured, setInsured] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    if (posterProfile) {
      setPosterName(posterProfile.displayName);
      setPosterArea(posterProfile.neighborhood);
      setPosterBio(posterProfile.bio);
    }
  }, [posterProfile]);

  useEffect(() => {
    if (taskerProfile) {
      setTaskerName(taskerProfile.displayName);
      setTaskerHeadline(taskerProfile.headline);
      setTaskerArea(taskerProfile.neighborhood);
      setTaskerRate(String(taskerProfile.hourlyRate));
      setTaskerBio(taskerProfile.bio);
      setTaskerSkills(taskerProfile.skills || []);
      setIdVerified(taskerProfile.idVerified);
      setInsured(taskerProfile.insured);
    }
  }, [taskerProfile]);

  useEffect(() => {
    if (!saveNotice) return;
    const t = setTimeout(() => setSaveNotice(null), 2800);
    return () => clearTimeout(t);
  }, [saveNotice]);

  if (!isOpen || !firebaseUser) return null;

  const uid = firebaseUser.uid;
  const currentPosterTasks = tasks.filter((t) => t.posterUid === uid);
  const currentTaskerTasks = tasks.filter(
    (t) =>
      t.assignedTaskerUid === uid ||
      t.offers.some((o) => o.taskerUid === uid)
  );
  const ledgerTasks = activeRole === 'poster' ? currentPosterTasks : currentTaskerTasks;

  const totalEscrowHeld = ledgerTasks
    .filter((t) => t.escrowStatus === 'held')
    .reduce((sum, t) => sum + t.escrowAmount, 0);
  const totalReleased = ledgerTasks
    .filter((t) => t.escrowStatus === 'released')
    .reduce((sum, t) => sum + t.escrowAmount, 0);

  const handleSavePoster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!posterProfile) return;
    setSaving(true);
    try {
      const updated = await savePosterProfile(
        uid,
        {
          displayName: posterName,
          neighborhood: posterArea,
          bio: posterBio,
          photoUrl: posterProfile.photoUrl || firebaseUser.photoURL || '',
        },
        false
      );
      onUpdatePosterProfile(updated);
      setSaveNotice('Poster profile saved to cloud.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTasker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskerProfile) return;
    setSaving(true);
    try {
      const updated = await saveTaskerProfile(
        uid,
        {
          displayName: taskerName,
          headline: taskerHeadline,
          neighborhood: taskerArea,
          bio: taskerBio,
          skills: taskerSkills,
          hourlyRate: Number(taskerRate) || 55,
          idVerified,
          insured,
          photoUrl: taskerProfile.photoUrl || firebaseUser.photoURL || '',
        },
        false
      );
      onUpdateTaskerProfile(updated);
      setSaveNotice('Tasker profile & verification settings saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVerification = async (field: 'idVerified' | 'insured', nextVal: boolean) => {
    if (!taskerProfile) return;
    const nextIdVerified = field === 'idVerified' ? nextVal : idVerified;
    const nextInsured = field === 'insured' ? nextVal : insured;
    setIdVerified(nextIdVerified);
    setInsured(nextInsured);
    const updated = await saveTaskerProfile(
      uid,
      {
        displayName: taskerName || taskerProfile.displayName,
        headline: taskerHeadline || taskerProfile.headline,
        neighborhood: taskerArea || taskerProfile.neighborhood,
        bio: taskerBio || taskerProfile.bio,
        skills: taskerSkills,
        hourlyRate: Number(taskerRate) || taskerProfile.hourlyRate,
        idVerified: nextIdVerified,
        insured: nextInsured,
        photoUrl: taskerProfile.photoUrl || firebaseUser.photoURL || '',
      },
      false
    );
    onUpdateTaskerProfile(updated);
    setSaveNotice(
      field === 'idVerified'
        ? `Identity verification ${nextVal ? 'enabled' : 'disabled'}.`
        : `Liability insurance badge ${nextVal ? 'enabled' : 'disabled'}.`
    );
  };

  const handleAddSkill = () => {
    const clean = newSkillInput.trim();
    if (!clean || taskerSkills.includes(clean) || taskerSkills.length >= 10) return;
    setTaskerSkills((prev) => [...prev, clean]);
    setNewSkillInput('');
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
        aria-labelledby="profile-workspace-title"
        className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-slate-50">
          <div className="flex items-center gap-4 min-w-0">
            <h3 id="profile-workspace-title" className="text-lg font-extrabold text-slate-950">
              Task Me Account Workspace
            </h3>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeRole('poster')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeRole === 'poster'
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Poster Profile
              </button>
              <button
                type="button"
                onClick={() => onChangeRole('tasker')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeRole === 'tasker'
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Tasker Profile
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 border border-slate-200 bg-white rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile workspace"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Workspace Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {saveNotice && (
            <div className="border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-lg px-4 py-2.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveNotice}</span>
            </div>
          )}

          {/* Role Activation Gate if selected tab profile doesn't exist yet */}
          {activeRole === 'poster' && !posterProfile ? (
            <div className="border border-slate-200 rounded-xl p-8 text-center bg-slate-50 space-y-3">
              <h4 className="text-base font-bold text-slate-950">
                You haven&apos;t set up a Poster profile yet
              </h4>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Activate your Poster profile to publish tasks on the map, fund escrow, and track
                your household spending ledger.
              </p>
              <button
                type="button"
                onClick={() => onActivateOtherRole('poster')}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
              >
                Activate Poster Profile
              </button>
            </div>
          ) : activeRole === 'tasker' && !taskerProfile ? (
            <div className="border border-slate-200 rounded-xl p-8 text-center bg-slate-50 space-y-3">
              <h4 className="text-base font-bold text-slate-950">
                You haven&apos;t set up a Tasker profile yet
              </h4>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Activate your Tasker profile to list your skills, verify your ID &amp; insurance,
                and submit offers on nearby jobs.
              </p>
              <button
                type="button"
                onClick={() => onActivateOtherRole('tasker')}
                className="px-4 py-2 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Activate Tasker Profile
              </button>
            </div>
          ) : (
            <>
              {/* Profile Editor Section */}
              {activeRole === 'poster' && posterProfile && (
                <form
                  onSubmit={handleSavePoster}
                  className="border border-slate-200 rounded-xl p-5 space-y-4 bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-950">
                        Poster Profile &amp; Neighborhood
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Signed in as {firebaseUser.email} · Private Poster details
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="edit-poster-name" className="block text-xs font-semibold text-slate-700 mb-1">
                        Display Name
                      </label>
                      <input
                        id="edit-poster-name"
                        type="text"
                        required
                        value={posterName}
                        onChange={(e) => setPosterName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-poster-area" className="block text-xs font-semibold text-slate-700 mb-1">
                        Neighborhood
                      </label>
                      <input
                        id="edit-poster-area"
                        type="text"
                        required
                        value={posterArea}
                        onChange={(e) => setPosterArea(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="edit-poster-bio" className="block text-xs font-semibold text-slate-700 mb-1">
                      Bio &amp; Task Notes
                    </label>
                    <textarea
                      id="edit-poster-bio"
                      rows={2}
                      value={posterBio}
                      onChange={(e) => setPosterBio(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </form>
              )}

              {activeRole === 'tasker' && taskerProfile && (
                <form
                  onSubmit={handleSaveTasker}
                  className="border border-slate-200 rounded-xl p-5 space-y-5 bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-950">
                        Public Tasker Profile &amp; Credentials
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Rating {taskerProfile.rating.toFixed(1)} ★ · {taskerProfile.completedTasks}{' '}
                        tasks completed · Visible to Posters on offers
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {saving ? 'Saving...' : 'Save Profile'}
                    </button>
                  </div>

                  {/* Verification & Insurance Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3 bg-slate-50">
                      <div className="flex items-center gap-2.5">
                        <UserCheck
                          className={`w-4 h-4 shrink-0 ${
                            idVerified ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-950">Identity Verified</div>
                          <div className="text-[11px] text-slate-500">
                            {idVerified ? 'Badge active on public profile' : 'Currently unverified'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={idVerified}
                        onClick={() => handleToggleVerification('idVerified', !idVerified)}
                        className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                          idVerified ? 'bg-emerald-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                            idVerified ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3 bg-slate-50">
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck
                          className={`w-4 h-4 shrink-0 ${
                            insured ? 'text-blue-600' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-950">
                            Liability Insurance
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {insured ? 'Coverage badge visible to Posters' : 'Not toggled on'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={insured}
                        onClick={() => handleToggleVerification('insured', !insured)}
                        className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                          insured ? 'bg-blue-600' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                            insured ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="edit-tasker-name" className="block text-xs font-semibold text-slate-700 mb-1">
                        Display Name
                      </label>
                      <input
                        id="edit-tasker-name"
                        type="text"
                        required
                        value={taskerName}
                        onChange={(e) => setTaskerName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-tasker-area" className="block text-xs font-semibold text-slate-700 mb-1">
                        Service Neighborhood
                      </label>
                      <input
                        id="edit-tasker-area"
                        type="text"
                        required
                        value={taskerArea}
                        onChange={(e) => setTaskerArea(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-tasker-rate" className="block text-xs font-semibold text-slate-700 mb-1">
                        Hourly Rate ($ USD)
                      </label>
                      <input
                        id="edit-tasker-rate"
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

                  <div>
                    <label htmlFor="edit-tasker-headline" className="block text-xs font-semibold text-slate-700 mb-1">
                      Specialty Headline
                    </label>
                    <input
                      id="edit-tasker-headline"
                      type="text"
                      required
                      value={taskerHeadline}
                      onChange={(e) => setTaskerHeadline(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label htmlFor="edit-tasker-bio" className="block text-xs font-semibold text-slate-700 mb-1">
                      Bio &amp; Equipment Summary
                    </label>
                    <textarea
                      id="edit-tasker-bio"
                      rows={2}
                      value={taskerBio}
                      onChange={(e) => setTaskerBio(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Skills ({taskerSkills.length}/10)
                    </span>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {taskerSkills.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() =>
                            setTaskerSkills((prev) => prev.filter((s) => s !== skill))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-800 rounded-md border border-slate-200 cursor-pointer"
                        >
                          <span>{skill}</span>
                          <X className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSkillInput}
                        onChange={(e) => setNewSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkill();
                          }
                        }}
                        placeholder="Add a skill (e.g. TV Mounting)"
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <button
                        type="button"
                        onClick={handleAddSkill}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Task History & Escrow Payment Ledger */}
              <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h4 className="text-base font-extrabold text-slate-950">
                      {activeRole === 'poster'
                        ? 'Posted Tasks & Escrow Ledger'
                        : 'Tasker Bids, Jobs & Payout Ledger'}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Live cloud summary across Pending, Held in Escrow, and Released payments
                    </p>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">Held in Escrow</div>
                      <div className="text-sm font-extrabold text-amber-700 font-mono-num">
                        ${totalEscrowHeld}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">
                        {activeRole === 'poster' ? 'Total Released' : 'Total Earned'}
                      </div>
                      <div className="text-sm font-extrabold text-emerald-700 font-mono-num">
                        ${totalReleased}
                      </div>
                    </div>
                  </div>
                </div>

                {ledgerTasks.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-600">
                    {activeRole === 'poster'
                      ? 'No cloud tasks posted yet. Click Post a task to create your first job.'
                      : 'No bids or assigned cloud jobs yet. Open any task on the map to submit an offer.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                          <th className="py-2.5 px-4 font-semibold">Task</th>
                          <th className="py-2.5 px-4 font-semibold">
                            {activeRole === 'poster' ? 'Assigned Tasker' : 'Poster'}
                          </th>
                          <th className="py-2.5 px-4 font-semibold">Escrow Status</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ledgerTasks.map((t) => {
                          const StatusIcon =
                            t.escrowStatus === 'released'
                              ? CheckCircle2
                              : t.escrowStatus === 'held'
                              ? Lock
                              : Clock;
                          const statusColor =
                            t.escrowStatus === 'released'
                              ? 'text-emerald-700'
                              : t.escrowStatus === 'held'
                              ? 'text-amber-700'
                              : 'text-blue-700';
                          const statusText =
                            t.escrowStatus === 'released'
                              ? 'Released'
                              : t.escrowStatus === 'held'
                              ? 'Held in Escrow'
                              : 'Pending';

                          return (
                            <tr key={t.id} className="hover:bg-slate-50/80">
                              <td className="py-3 px-4">
                                <div className="font-semibold text-slate-950">{t.title}</div>
                                <div className="text-xs text-slate-500">
                                  {t.category} · {t.when}
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs text-slate-700">
                                {activeRole === 'poster'
                                  ? t.assignedTasker || 'Awaiting offer'
                                  : t.posterName || 'Requester'}
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusColor}`}
                                >
                                  <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                                  {statusText}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-mono-num font-bold text-slate-950">
                                ${t.escrowAmount}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-2">
                                  {activeRole === 'poster' && t.escrowStatus === 'held' && (
                                    <button
                                      type="button"
                                      onClick={() => onMarkComplete(t.id)}
                                      className="px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer whitespace-nowrap"
                                    >
                                      Mark Complete
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenTaskDetail(t.id);
                                    }}
                                    className="px-2.5 py-1 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                                  >
                                    Inspect
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
