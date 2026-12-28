import { Info } from 'lucide-react';
import { getScoreColorClasses } from '../../utils/formatters.js';

export function ReliabilityGauge({ reliability }) {
  const score = reliability?.score ?? null;
  const colors = getScoreColorClasses(score);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset =
    score === null ? circumference : circumference - (score / 100) * circumference;

  const rows = reliability?.breakdown
    ? [
        { label: 'Availability', ...reliability.breakdown.availability },
        { label: 'Latency Health', ...reliability.breakdown.latencyHealth },
        { label: 'Recent Stability (last 10)', ...reliability.breakdown.recentStability },
        { label: 'Error Severity', ...reliability.breakdown.errorSeverity },
      ]
    : [];

  return (
    <div className="card-elevated rounded-2xl p-6 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#212A31]">Endpoint Reliability Score</h3>
          <p className="mt-0.5 text-[11px] text-[#647A80]">
            EndpointX-defined metric (0–100) — not an industry SLA standard.
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${colors.bg} ${colors.border} ${colors.text}`}
        >
          {reliability?.label || 'Calibrating'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
          <svg className="h-28 w-28 -rotate-90" viewBox="0 0 110 110">
            <circle
              cx="55"
              cy="55"
              r={radius}
              stroke="#D3D9D4"
              strokeWidth="10"
              fill="none"
            />
            <circle
              cx="55"
              cy="55"
              r={radius}
              stroke={colors.stroke}
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-display text-2xl font-extrabold tabular-nums ${colors.text}`}>
              {score === null ? '—' : score}
            </span>
            <span className="text-[10px] font-semibold text-[#748D92]">/ 100</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-3">
          {rows.map((row) => {
            const pct = row.max > 0 ? Math.min(100, (row.points / row.max) * 100) : 0;
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[#46575D]">{row.label}</span>
                  <span className="font-mono font-semibold text-[#212A31] tabular-nums">
                    {row.points} / {row.max}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#E6ECE9] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#124E66] to-[#748D92] transition-all duration-700"
                    style={{ width: `${score === null ? 0 : pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-[#D3D9D4] bg-[#F3F6F4] px-3.5 py-2.5 text-[11px] text-[#46575D]">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#124E66] mt-0.5" />
        <span>
          {reliability?.note ||
            'Computed transparently from availability (50), latency health (25), recent stability (15), and error severity (10).'}
          {reliability?.sampleSize !== undefined && (
            <>
              {' '}
              Current sample: <strong className="text-[#212A31]">{reliability.sampleSize}</strong> check(s).
            </>
          )}
        </span>
      </div>
    </div>
  );
}
