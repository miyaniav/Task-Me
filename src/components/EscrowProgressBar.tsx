import { CheckCircle2, Clock, Lock, ShieldCheck } from 'lucide-react';
import type { EscrowStatus } from '../types/marketplace';

interface EscrowProgressBarProps {
  status: EscrowStatus;
  amount: number;
  assignedTasker?: string;
  completedAt?: string;
  onMarkComplete?: () => void;
  compact?: boolean;
}

const STEPS: { key: EscrowStatus; label: string; description: string }[] = [
  {
    key: 'pending',
    label: 'Pending',
    description: 'Awaiting offer acceptance',
  },
  {
    key: 'held',
    label: 'Held in Escrow',
    description: 'Funds safely locked until completion',
  },
  {
    key: 'released',
    label: 'Released',
    description: 'Paid out to Tasker',
  },
];

export default function EscrowProgressBar({
  status,
  amount,
  assignedTasker,
  completedAt,
  onMarkComplete,
  compact = false,
}: EscrowProgressBarProps) {
  const activeIndex = status === 'pending' ? 0 : status === 'held' ? 1 : 2;
  const progressPercent = status === 'pending' ? 18 : status === 'held' ? 62 : 100;

  const statusMeta = {
    pending: {
      text: 'Pending Offer Acceptance',
      detail: 'Select a Tasker offer below to fund and lock escrow.',
      barClass: 'bg-blue-600',
      textClass: 'text-blue-700',
      Icon: Clock,
    },
    held: {
      text: 'Held in Escrow',
      detail: assignedTasker
        ? `$${amount} locked for ${assignedTasker}. Release funds once the job is done.`
        : `$${amount} locked in Task Me Escrow.`,
      barClass: 'bg-amber-500',
      textClass: 'text-amber-700',
      Icon: Lock,
    },
    released: {
      text: 'Funds Released',
      detail: assignedTasker
        ? `$${amount} released to ${assignedTasker}${completedAt ? ` · ${completedAt}` : ''}.`
        : `$${amount} released to Tasker.`,
      barClass: 'bg-emerald-600',
      textClass: 'text-emerald-700',
      Icon: CheckCircle2,
    },
  }[status];

  const StatusIcon = statusMeta.Icon;

  if (compact) {
    return (
      <div className="pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.textClass}`}>
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Escrow: {statusMeta.text}</span>
          </span>
          <span className="font-mono-num text-slate-600 font-medium">${amount}</span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${statusMeta.barClass}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Escrow Payment Protection</span>
          </div>
          <div className="flex items-center gap-2">
            <StatusIcon className={`w-4 h-4 shrink-0 ${statusMeta.textClass}`} />
            <h4 className={`text-sm font-bold ${statusMeta.textClass}`}>{statusMeta.text}</h4>
          </div>
          <p className="text-xs text-slate-600 mt-1">{statusMeta.detail}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs text-slate-500">Escrow Amount</div>
            <div className="text-lg font-extrabold text-slate-950 font-mono-num">${amount}</div>
          </div>

          {status === 'held' && onMarkComplete && (
            <button
              type="button"
              onClick={onMarkComplete}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Mark as Complete
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-3">
        <div
          className={`h-full rounded-full transition-all duration-300 ${statusMeta.barClass}`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 3-Step Milestones */}
      <div className="grid grid-cols-3 gap-2">
        {STEPS.map((step, idx) => {
          const isReached = idx <= activeIndex;
          const isCurrent = idx === activeIndex;
          return (
            <div key={step.key} className="min-w-0">
              <div
                className={`text-xs font-bold truncate ${
                  isCurrent
                    ? 'text-slate-950'
                    : isReached
                    ? 'text-slate-700'
                    : 'text-slate-400'
                }`}
              >
                0{idx + 1}. {step.label}
              </div>
              <div className="text-[11px] text-slate-500 truncate">{step.description}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
