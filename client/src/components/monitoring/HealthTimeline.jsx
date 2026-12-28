import { useMemo, useState } from 'react';
import { formatBytes, formatDateTime, formatDuration } from '../../utils/formatters.js';

const BAR_COLORS = {
  success: 'bg-emerald-500 hover:bg-emerald-600',
  slow: 'bg-amber-400 hover:bg-amber-500',
  failed: 'bg-rose-500 hover:bg-rose-600',
  timeout: 'bg-rose-600 hover:bg-rose-700',
  gap: 'bg-slate-200 border border-dashed border-slate-400 hover:bg-slate-300',
};

export function HealthTimeline({ checks = [], intervalMinutes = 5, compact = false }) {
  const [selected, setSelected] = useState(null);

  const slots = useMemo(() => {
    if (!checks || checks.length === 0) return [];
    const expectedMs = Math.max(1, intervalMinutes) * 60 * 1000;
    const gapThresholdMs = expectedMs * 1.8;

    const result = [];
    for (let i = 0; i < checks.length; i += 1) {
      const current = checks[i];
      if (i > 0) {
        const prev = checks[i - 1];
        const diff =
          new Date(current.checkedAt).getTime() - new Date(prev.checkedAt).getTime();
        if (diff > gapThresholdMs) {
          result.push({
            id: `gap-${prev.checkedAt}-${current.checkedAt}`,
            outcome: 'gap',
            checkedAt: prev.checkedAt,
            gapEndAt: current.checkedAt,
            gapMinutes: Math.round(diff / 60000),
          });
        }
      }
      result.push(current);
    }
    return result.slice(compact ? -24 : -60);
  }, [checks, intervalMinutes, compact]);

  if (slots.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D3D9D4] bg-[#F3F6F4] px-3 py-2 text-[11px] font-medium text-[#748D92]">
        No checks recorded yet
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className={`flex items-end gap-1 ${compact ? 'h-5' : 'h-12 rounded-xl border border-[#D3D9D4] bg-[#F3F6F4] p-2'}`}>
        {slots.map((slot) => {
          const isSelected = selected?.id === slot.id;
          const colorClass = BAR_COLORS[slot.outcome] || BAR_COLORS.failed;
          const heightClass = compact
            ? slot.outcome === 'gap'
              ? 'h-2.5'
              : 'h-4'
            : slot.outcome === 'success'
            ? 'h-8'
            : slot.outcome === 'slow'
            ? 'h-6'
            : slot.outcome === 'gap'
            ? 'h-3.5'
            : 'h-7';

          return (
            <button
              key={slot.id || slot._id || slot.checkedAt}
              type="button"
              onClick={() => !compact && setSelected(isSelected ? null : slot)}
              title={
                slot.outcome === 'gap'
                  ? `Missing monitoring data (~${slot.gapMinutes} min gap)`
                  : `${slot.outcome.toUpperCase()} • ${slot.statusCode ?? 'ERR'} • ${formatDuration(
                      slot.responseTimeMs
                    )} • ${formatDateTime(slot.checkedAt)}`
              }
              className={`flex-1 min-w-[4px] rounded-xs transition-all duration-150 hover:scale-y-110 cursor-pointer ${colorClass} ${heightClass} ${
                isSelected ? 'ring-2 ring-[#124E66] ring-offset-1 ring-offset-slate-50' : ''
              }`}
            />
          );
        })}
      </div>

      {!compact && (
        <>
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-[#46575D]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Success
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
              Slow
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
              Failed / Timeout
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-200 border border-dashed border-slate-400" />
              Missing data gap
            </span>
            <span className="ml-auto text-[#748D92]">Click any bar to inspect details</span>
          </div>

          {selected && (
            <div className="animate-page-in rounded-xl border border-[#124E66]/15 bg-[#124E66]/6 p-4 text-xs">
              {selected.outcome === 'gap' ? (
                <div className="space-y-1">
                  <p className="font-bold text-[#212A31]">Missing Monitoring Data Gap</p>
                  <p className="text-[#46575D]">
                    No check was recorded for approximately{' '}
                    <span className="font-mono font-semibold text-[#212A31]">
                      {selected.gapMinutes} minutes
                    </span>{' '}
                    between {formatDateTime(selected.checkedAt)} and{' '}
                    {formatDateTime(selected.gapEndAt)}. This can happen if the server was stopped
                    or the monitor was paused.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#647A80]">Outcome</p>
                    <p className="mt-0.5 font-bold capitalize text-[#212A31]">{selected.outcome}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#647A80]">HTTP Status</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#212A31]">{selected.statusCode ?? 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#647A80]">Response Time</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#212A31] tabular-nums">
                      {formatDuration(selected.responseTimeMs)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#647A80]">Size</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#212A31] tabular-nums">
                      {formatBytes(selected.responseSizeBytes)}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-4 border-t border-[#124E66]/15 pt-2 flex flex-wrap justify-between gap-2">
                    <span className="text-[#46575D]">
                      Checked: <span className="font-mono font-semibold text-[#212A31]">{formatDateTime(selected.checkedAt)}</span>
                    </span>
                    {selected.errorMessage && (
                      <span className="text-rose-600 font-mono font-medium">{selected.errorMessage}</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
