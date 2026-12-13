interface StatusBadgeProps {
  value: string;
}

const STYLES: Record<string, string> = {
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  returned: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',

  approved: 'bg-purple-50 text-purple-700 border-purple-200',
  reserved: 'bg-purple-50 text-purple-700 border-purple-200',
  in_use: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  active: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',

  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  open: 'bg-amber-50 text-amber-700 border-amber-200',
  fair: 'bg-amber-50 text-amber-700 border-amber-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',

  maintenance: 'bg-rose-50 text-rose-700 border-rose-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  damaged: 'bg-rose-50 text-rose-700 border-rose-200',
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  critical: 'bg-red-100 text-red-800 border-red-300',

  archived: 'bg-slate-100 text-slate-500 border-slate-200',
  cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  low: 'bg-slate-50 text-slate-600 border-slate-200',
  excellent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  good: 'bg-purple-50 text-purple-700 border-purple-200',
};

export function StatusBadge({ value }: StatusBadgeProps) {
  const style =
    STYLES[value] || 'bg-purple-50 text-purple-700 border-purple-200';
  const label = value.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${style}`}
    >
      {label}
    </span>
  );
}
