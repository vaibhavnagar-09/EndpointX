import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  Send,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/common/Button.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import {
  MethodBadge,
  MonitorStateBadge,
  StatusBadge,
} from '../components/common/Badges.jsx';
import {
  LatencyTrendChart,
  StatusDistributionChart,
} from '../components/charts/Charts.jsx';
import { analyticsService } from '../services/analyticsService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import {
  formatDuration,
  formatRelativeTime,
  truncateUrl,
} from '../utils/formatters.js';

export function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [ov, tr] = await Promise.all([
        analyticsService.getOverview(),
        analyticsService.getTrends('7d'),
      ]);
      setOverview(ov);
      setTrends(tr);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const req = overview?.requests || { total: 0, successful: 0, failed: 0, avgResponseTimeMs: 0 };
  const mon = overview?.monitoring || {
    totalMonitors: 0,
    uptimePercent7d: null,
    monitors: [],
    healthCounts: {},
  };

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Welcome back, {user?.name?.split(' ')[0] || 'Developer'}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live API testing activity, latency trends, and endpoint health overview.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadDashboard} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Link to="/workspace">
            <Button size="sm">
              <Send className="h-3.5 w-3.5" />
              Test API
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total API Requests"
          value={loading ? '—' : req.total}
          subtitle={req.successRate !== null ? `${req.successRate}% success rate` : 'Last 30 days'}
          icon={Send}
          accent="indigo"
        />
        <StatCard
          label="Successful / Failed"
          value={loading ? '—' : `${req.successful} / ${req.failed}`}
          subtitle="Workspace request executions"
          icon={req.failed > req.successful ? XCircle : CheckCircle2}
          accent={req.failed > req.successful ? 'rose' : 'emerald'}
        />
        <StatCard
          label="Avg Response Time"
          value={loading ? '—' : formatDuration(req.avgResponseTimeMs)}
          subtitle="Across executed requests"
          icon={Clock}
          accent="sky"
        />
        <StatCard
          label="Monitored Uptime (7d)"
          value={
            loading
              ? '—'
              : mon.uptimePercent7d !== null
              ? `${mon.uptimePercent7d}%`
              : 'N/A'
          }
          subtitle={`${mon.totalMonitors} monitor${mon.totalMonitors === 1 ? '' : 's'} configured`}
          icon={Activity}
          accent="emerald"
        />
      </div>

      {/* charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-xl border card-elevated p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Response Time Trend (7d)</h2>
              <p className="text-xs text-ink-subtle">Average latency across workspace executions</p>
            </div>
            <Link to="/analytics" className="text-xs text-[#124E66] hover:text-[#124E66]">
              View analytics
            </Link>
          </div>
          <LatencyTrendChart data={trends?.requestSeries || []} color="#124E66" />
        </div>

        <div className="rounded-xl border card-elevated p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-ink">Success vs Failure</h2>
            <p className="text-xs text-ink-subtle">Workspace requests (last 7 days)</p>
          </div>
          <StatusDistributionChart data={trends?.requestDistribution || []} />
        </div>
      </div>

      {/* monitors and recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-elevated rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Endpoint Health Overview</h2>
            <Link
              to="/monitoring"
              className="inline-flex items-center gap-1 text-xs text-[#124E66] hover:text-[#124E66]"
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {mon.monitors.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-xs text-ink-muted">No endpoint monitors yet.</p>
              <Link to="/monitoring" className="inline-block mt-3">
                <Button variant="secondary" size="sm">
                  Create Monitor
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {mon.monitors.slice(0, 6).map((m) => (
                <Link
                  key={m.id}
                  to={`/monitoring/${m.id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#F3F6F4] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <MethodBadge method={m.method} />
                      <span className="truncate text-sm font-medium text-ink">{m.name}</span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-ink-subtle">
                      {truncateUrl(m.url, 48)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline font-mono text-xs text-ink-muted tabular-nums">
                      {m.reliabilityScore !== null ? `${m.reliabilityScore}/100` : 'Calibrating'}
                    </span>
                    <MonitorStateBadge status={m.status} currentState={m.currentState} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card-elevated rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Recent Activity</h2>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs text-[#124E66] hover:text-[#124E66]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!overview?.recentActivity?.length ? (
            <div className="p-8 text-center">
              <p className="text-xs text-ink-muted">No recent executions recorded.</p>
              <Link to="/workspace" className="inline-block mt-3">
                <Button variant="secondary" size="sm">
                  Send First Request
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-line">
              {overview.recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-xs"
                >
                  <div className="min-w-0 flex-1 flex items-center gap-2.5">
                    <MethodBadge method={item.method} />
                    <span className="truncate font-mono text-ink-muted">
                      {truncateUrl(item.url, 38)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <StatusBadge
                      statusCode={item.statusCode}
                      fallbackLabel={item.errorType === 'TIMEOUT' ? 'TMO' : 'ERR'}
                    />
                    <span className="font-mono text-ink-subtle tabular-nums w-14 text-right">
                      {formatDuration(item.responseTimeMs)}
                    </span>
                    <span className="hidden sm:inline text-ink-subtle w-14 text-right">
                      {formatRelativeTime(item.executedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
