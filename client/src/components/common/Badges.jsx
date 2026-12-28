const METHOD_STYLES = {
  GET: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  POST: 'bg-sky-50 text-sky-700 border-sky-200',
  PUT: 'bg-amber-50 text-amber-700 border-amber-200',
  PATCH: 'bg-violet-50 text-violet-700 border-violet-200',
  DELETE: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function MethodBadge({ method = 'GET', className = '' }) {
  const upper = String(method).toUpperCase();
  const styles = METHOD_STYLES[upper] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide shrink-0 ${styles} ${className}`}
    >
      {upper}
    </span>
  );
}

export function StatusBadge({ statusCode, fallbackLabel = 'ERR' }) {
  if (!statusCode) {
    return (
      <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-700">
        {fallbackLabel}
      </span>
    );
  }

  let styles = 'border-emerald-200 bg-emerald-50 text-emerald-700';
  if (statusCode >= 500) {
    styles = 'border-rose-200 bg-rose-50 text-rose-700';
  } else if (statusCode >= 400) {
    styles = 'border-amber-200 bg-amber-50 text-amber-700';
  } else if (statusCode >= 300) {
    styles = 'border-sky-200 bg-sky-50 text-sky-700';
  }

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${styles}`}
    >
      {statusCode}
    </span>
  );
}

export function MonitorStateBadge({ status, currentState }) {
  if (status === 'paused') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Paused
      </span>
    );
  }

  const map = {
    online: {
      label: 'Online',
      classes: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      dot: 'bg-emerald-500',
      pulse: true,
    },
    degraded: {
      label: 'Degraded',
      classes: 'border-amber-200 bg-amber-50 text-amber-700',
      dot: 'bg-amber-500',
      pulse: true,
    },
    offline: {
      label: 'Offline',
      classes: 'border-rose-200 bg-rose-50 text-rose-700',
      dot: 'bg-rose-500',
      pulse: false,
    },
    pending: {
      label: 'Pending',
      classes: 'border-sky-200 bg-sky-50 text-sky-700',
      dot: 'bg-sky-500',
      pulse: false,
    },
  };

  const cfg = map[currentState] || map.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cfg.classes}`}
    >
      <span className="relative flex h-2 w-2">
        {cfg.pulse && (
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${cfg.dot}`}
          />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${cfg.dot}`} />
      </span>
      {cfg.label}
    </span>
  );
}
