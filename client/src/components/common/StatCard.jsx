export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#B8C2BD] bg-white px-6 py-14 text-center shadow-xs">
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#124E66]/10 border border-[#124E66]/15 text-[#124E66] mb-3.5">
          <Icon className="h-5.5 w-5.5" />
        </div>
      )}
      <h3 className="text-sm font-bold text-[#212A31]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-xs text-[#647A80] leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, subtitle, icon: Icon, accent = 'indigo' }) {
  const accentMap = {
    indigo: 'bg-[#124E66]/10 border-[#124E66]/20 text-[#124E66]',
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    rose: 'bg-rose-50 border-rose-200 text-rose-700',
    sky: 'bg-[#748D92]/15 border-[#748D92]/25 text-[#2E3944]',
    amber: 'bg-amber-50 border-amber-200 text-amber-700',
  };

  return (
    <div className="card-interactive rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-[#647A80] uppercase tracking-wider">
            {label}
          </p>
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#212A31] tabular-nums">
            {value}
          </p>
          {subtitle && <p className="mt-1 text-xs text-[#647A80]">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${accentMap[accent] || accentMap.indigo}`}
          >
            <Icon className="h-4.5 w-4.5" />
          </div>
        )}
      </div>
    </div>
  );
}
