import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pause, Play, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { MethodBadge, MonitorStateBadge, StatusBadge } from '../components/common/Badges.jsx';
import { ReliabilityGauge } from '../components/monitoring/ReliabilityGauge.jsx';
import { HealthTimeline } from '../components/monitoring/HealthTimeline.jsx';
import { LatencyTrendChart } from '../components/charts/Charts.jsx';
import { monitorService } from '../services/monitorService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import { formatBytes, formatDateTime, formatDuration } from '../utils/formatters.js';

export function MonitorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [monitor, setMonitor] = useState(null);
  const [reliability, setReliability] = useState(null);
  const [checks, setChecks] = useState([]);
  const [range, setRange] = useState('24h');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [detail, checkData] = await Promise.all([
        monitorService.getById(id),
        monitorService.getChecks(id, { range, limit: 60 }),
      ]);
      setMonitor(detail.monitor);
      setReliability(detail.reliability);
      setChecks(checkData.checks || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load monitor details.'));
    } finally {
      setLoading(false);
    }
  }, [id, range]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleRunNow() {
    setRunning(true);
    try {
      await monitorService.runNow(id);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Check failed to run.'));
    } finally {
      setRunning(false);
    }
  }

  async function handleTogglePause() {
    if (!monitor) return;
    try {
      if (monitor.status === 'paused') {
        await monitorService.resume(id);
      } else {
        await monitorService.pause(id);
      }
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not change monitor status.'));
    }
  }

  async function handleDelete() {
    if (!monitor || !window.confirm(`Delete monitor "${monitor.name}"?`)) return;
    try {
      await monitorService.remove(id);
      navigate('/monitoring');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete monitor.'));
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-sm text-ink-muted">Loading monitor details...</div>;
  }

  if (!monitor) {
    return (
      <div className="space-y-4">
        <Link to="/monitoring" className="inline-flex items-center gap-1.5 text-xs text-[#124E66]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Monitoring
        </Link>
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error || 'Monitor not found.'}
        </div>
      </div>
    );
  }

  const latencySeries = checks.map((c) => ({
    bucket: new Date(c.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    avgLatency: c.responseTimeMs,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <Link
          to="/monitoring"
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink w-fit"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Monitoring
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <MethodBadge method={monitor.method} />
              <h1 className="text-2xl font-semibold tracking-tight text-ink">{monitor.name}</h1>
              <MonitorStateBadge status={monitor.status} currentState={monitor.currentState} />
            </div>
            <p className="font-mono text-xs text-ink-muted break-all">{monitor.url}</p>
            <p className="text-xs text-ink-subtle">
              Every {monitor.intervalMinutes} min · Slow threshold {monitor.slowThresholdMs} ms · Expected{' '}
              {(monitor.expectedStatusCodes || []).join(', ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" loading={running} onClick={handleRunNow}>
              <RefreshCw className="h-3.5 w-3.5" />
              Run Check Now
            </Button>
            <Button variant="secondary" size="sm" onClick={handleTogglePause}>
              {monitor.status === 'paused' ? (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              )}
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete}>
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* reliability score */}
      <ReliabilityGauge reliability={reliability} />

      {/* health timeline */}
      <div className="rounded-xl border card-elevated p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-ink">Endpoint Health Timeline</h2>
            <p className="text-xs text-ink-subtle">
              Click any check slot to inspect HTTP status, latency, size, or missing data gap.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-line bg-elevated p-0.5">
            {['24h', '7d', '30d'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2.5 py-1 text-xs font-mono cursor-pointer transition-colors ${
                  range === r ? 'bg-[#124E66] text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <HealthTimeline checks={checks} intervalMinutes={monitor.intervalMinutes} />
      </div>

      {/* latency chart */}
      <div className="rounded-xl border card-elevated p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-ink">Response Time History ({range})</h2>
          <p className="text-xs text-ink-subtle">Individual check latency over selected range</p>
        </div>
        <LatencyTrendChart data={latencySeries} color="#748D92" />
      </div>

      {/* checks table */}
      <div className="card-elevated rounded-2xl overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-ink">Recent Check Logs</h2>
        </div>
        {checks.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-subtle">
            No checks yet. Click "Run Check Now" to execute the first check.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line bg-[#F3F6F4] text-[11px] uppercase tracking-wider text-ink-subtle">
                <tr>
                  <th className="px-4 py-3 font-medium">Checked At</th>
                  <th className="px-4 py-3 font-medium">Outcome</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Latency</th>
                  <th className="px-4 py-3 font-medium">Size</th>
                  <th className="px-4 py-3 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {checks
                  .slice()
                  .reverse()
                  .slice(0, 20)
                  .map((c) => (
                    <tr key={c.id || c._id} className="hover:bg-[#F3F6F4]">
                      <td className="px-4 py-2.5 text-ink-muted whitespace-nowrap">
                        {formatDateTime(c.checkedAt)}
                      </td>
                      <td className="px-4 py-2.5 capitalize font-medium text-ink">
                        {c.outcome}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge
                          statusCode={c.statusCode}
                          fallbackLabel={c.outcome === 'timeout' ? 'TMO' : 'ERR'}
                        />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-ink-muted tabular-nums">
                        {formatDuration(c.responseTimeMs)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-ink-subtle tabular-nums">
                        {formatBytes(c.responseSizeBytes)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-rose-600">
                        {c.errorMessage || '—'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
