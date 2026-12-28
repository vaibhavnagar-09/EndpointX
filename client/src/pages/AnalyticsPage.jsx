import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, Info, TrendingDown } from 'lucide-react';
import { MethodBadge } from '../components/common/Badges.jsx';
import {
  EndpointComparisonChart,
  LatencyTrendChart,
  StatusDistributionChart,
} from '../components/charts/Charts.jsx';
import { analyticsService } from '../services/analyticsService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import { formatDuration, getScoreColorClasses } from '../utils/formatters.js';

export function AnalyticsPage() {
  const [range, setRange] = useState('7d');
  const [trends, setTrends] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tr, cmp, ins] = await Promise.all([
        analyticsService.getTrends(range),
        analyticsService.getComparison(range),
        analyticsService.getInsights(),
      ]);
      setTrends(tr);
      setComparison(cmp);
      setInsights(ins);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load analytics data.'));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const endpoints = comparison?.endpoints || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Analytics & Insights</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Historical uptime, latency trends, endpoint comparisons, and deterministic performance insights.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-1 w-fit">
          {['24h', '7d', '30d'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-md px-3 py-1.5 text-xs font-mono cursor-pointer transition-colors ${
                range === r ? 'bg-[#124E66] text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-xl border card-elevated p-5">
          <h2 className="text-sm font-semibold text-ink">Monitored Response Time Trend ({range})</h2>
          <p className="text-xs text-ink-subtle mb-4">Average latency from scheduled MonitorCheck logs</p>
          <LatencyTrendChart data={trends?.monitorSeries || []} color="#748D92" />
        </div>
        <div className="rounded-xl border card-elevated p-5">
          <h2 className="text-sm font-semibold text-ink">Check Outcome Distribution</h2>
          <p className="text-xs text-ink-subtle mb-4">Healthy, slow, failed, and timeout checks</p>
          <StatusDistributionChart data={trends?.monitorDistribution || []} />
        </div>
      </div>

      {/* comparison chart */}
      <div className="rounded-xl border card-elevated p-5">
        <h2 className="text-sm font-semibold text-ink">Endpoint Latency Comparison ({range})</h2>
        <p className="text-xs text-ink-subtle mb-4">
          Average vs peak response time across monitored APIs
        </p>
        <EndpointComparisonChart data={endpoints} />
      </div>

      {/* insights */}
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-xs text-ink-muted">
          <Info className="h-4 w-4 shrink-0 text-[#124E66] mt-0.5" />
          <span>
            <strong className="text-ink">Transparent Calculation (No AI claims):</strong>{' '}
            {insights?.methodology ||
              'Insights are computed with deterministic SQL/MongoDB aggregations over recent monitoring checks.'}
          </span>
        </div>

        {/* slowdown alerts */}
        {insights?.degradationAlerts?.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm">
              <AlertTriangle className="h-4 w-4" />
              Recent Performance Degradation Detected
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {insights.degradationAlerts.map((alert) => (
                <Link
                  key={alert.monitorId}
                  to={`/monitoring/${alert.monitorId}`}
                  className="rounded-lg border border-amber-200 bg-white p-3.5 text-xs hover:border-amber-300 transition-colors"
                >
                  <p className="font-semibold text-ink">{alert.name}</p>
                  <p className="mt-1 text-amber-700 font-mono">
                    +{alert.increasePercent}% slower ({alert.baselineAvgMs} ms → {alert.recentAvgMs} ms)
                  </p>
                  <p className="mt-0.5 text-ink-subtle">
                    Last 24h ({alert.recentChecks} checks) vs prior 6d baseline ({alert.baselineChecks} checks)
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* slowest apis */}
          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="border-b border-line px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#124E66]" />
                Slowest Endpoints (7d)
              </h3>
              {insights?.overallAvgLatencyMs !== null && (
                <span className="text-[11px] font-mono text-ink-subtle">
                  Overall avg: {formatDuration(insights?.overallAvgLatencyMs)}
                </span>
              )}
            </div>
            {!insights?.slowestEndpoints?.length ? (
              <div className="p-8 text-center text-xs text-ink-subtle">
                {loading ? 'Calculating...' : 'Run monitor checks to rank endpoint latency.'}
              </div>
            ) : (
              <div className="divide-y divide-line">
                {insights.slowestEndpoints.map((ep) => (
                  <Link
                    key={ep.id}
                    to={`/monitoring/${ep.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#F3F6F4] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MethodBadge method={ep.method} />
                      <span className="truncate font-medium text-ink">{ep.name}</span>
                    </div>
                    <span className="font-mono text-amber-700 tabular-nums shrink-0">
                      {formatDuration(ep.avgLatencyMs)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* failing apis */}
          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="border-b border-line px-5 py-3.5">
              <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-rose-600" />
                Most Frequently Failing (7d)
              </h3>
            </div>
            {!insights?.mostFailingEndpoints?.length ? (
              <div className="p-8 text-center text-xs text-ink-subtle">
                {loading ? 'Calculating...' : 'Zero failing endpoints recorded in the last 7 days.'}
              </div>
            ) : (
              <div className="divide-y divide-line">
                {insights.mostFailingEndpoints.map((ep) => (
                  <Link
                    key={ep.id}
                    to={`/monitoring/${ep.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#F3F6F4] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MethodBadge method={ep.method} />
                      <span className="truncate font-medium text-ink">{ep.name}</span>
                    </div>
                    <span className="font-mono text-rose-600 tabular-nums shrink-0">
                      {ep.failureRate}% failure
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* uptime table */}
      <div className="card-elevated rounded-2xl overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-ink">Endpoint Uptime & Reliability Table ({range})</h2>
        </div>
        {endpoints.length === 0 ? (
          <div className="p-8 text-center text-xs text-ink-subtle">No monitors created yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line bg-[#F3F6F4] text-[11px] uppercase tracking-wider text-ink-subtle">
                <tr>
                  <th className="px-4 py-3 font-medium">Endpoint</th>
                  <th className="px-4 py-3 font-medium">Checks</th>
                  <th className="px-4 py-3 font-medium">Uptime</th>
                  <th className="px-4 py-3 font-medium">Avg Latency</th>
                  <th className="px-4 py-3 font-medium">Peak Latency</th>
                  <th className="px-4 py-3 font-medium">Reliability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {endpoints.map((ep) => {
                  const scoreColors = getScoreColorClasses(ep.reliabilityScore);
                  return (
                    <tr key={ep.id} className="hover:bg-[#F3F6F4]">
                      <td className="px-4 py-3">
                        <Link to={`/monitoring/${ep.id}`} className="flex items-center gap-2 hover:text-[#124E66]">
                          <MethodBadge method={ep.method} />
                          <span className="font-medium text-ink">{ep.name}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-muted tabular-nums">{ep.totalChecks}</td>
                      <td className="px-4 py-3 font-mono text-emerald-700 tabular-nums">
                        {ep.uptimePercent !== null ? `${ep.uptimePercent}%` : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-muted tabular-nums">
                        {formatDuration(ep.avgLatencyMs)}
                      </td>
                      <td className="px-4 py-3 font-mono text-ink-subtle tabular-nums">
                        {formatDuration(ep.maxLatencyMs)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-mono font-semibold tabular-nums ${scoreColors.text}`}>
                          {ep.reliabilityScore !== null ? `${ep.reliabilityScore}/100` : 'Calibrating'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
