import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ExternalLink,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { EmptyState } from '../components/common/StatCard.jsx';
import { MethodBadge, MonitorStateBadge } from '../components/common/Badges.jsx';
import { HealthTimeline } from '../components/monitoring/HealthTimeline.jsx';
import { monitorService } from '../services/monitorService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import {
  formatDuration,
  formatRelativeTime,
  getScoreColorClasses,
  truncateUrl,
} from '../utils/formatters.js';

const INTERVAL_OPTIONS = [1, 5, 10, 15, 30, 60];

export function MonitoringPage() {
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  // Create modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    url: '',
    method: 'GET',
    intervalMinutes: 5,
    slowThresholdMs: 1000,
    expectedCodes: '200, 201, 204',
  });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMonitors = useCallback(async () => {
    setError('');
    try {
      const list = await monitorService.list();
      setMonitors(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load monitors.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitors();
    // refresh every 30 seconds
    const timer = setInterval(loadMonitors, 30000);
    return () => clearInterval(timer);
  }, [loadMonitors]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    if (form.name.trim().length < 2) {
      setFormError('Monitor name must be at least 2 characters.');
      return;
    }
    if (!form.url.trim()) {
      setFormError('Target URL is required.');
      return;
    }

    const expectedStatusCodes = form.expectedCodes
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 100 && n <= 599);

    if (expectedStatusCodes.length === 0) {
      setFormError('Provide at least one valid expected HTTP status code (e.g. 200).');
      return;
    }

    setSaving(true);
    try {
      await monitorService.create({
        name: form.name.trim(),
        url: form.url.trim(),
        method: form.method,
        intervalMinutes: Number(form.intervalMinutes),
        slowThresholdMs: Number(form.slowThresholdMs),
        expectedStatusCodes,
      });
      setModalOpen(false);
      setForm({
        name: '',
        url: '',
        method: 'GET',
        intervalMinutes: 5,
        slowThresholdMs: 1000,
        expectedCodes: '200, 201, 204',
      });
      // reload again after a second so first check appears
      setTimeout(loadMonitors, 1200);
      await loadMonitors();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not create monitor.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePause(m) {
    setBusyId(m.id);
    try {
      if (m.status === 'paused') {
        await monitorService.resume(m.id);
      } else {
        await monitorService.pause(m.id);
      }
      await loadMonitors();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update monitor state.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRunNow(m) {
    setBusyId(m.id);
    try {
      await monitorService.runNow(m.id);
      await loadMonitors();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Manual check failed.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(m) {
    if (!window.confirm(`Delete monitor "${m.name}" and all its check history?`)) return;
    setBusyId(m.id);
    try {
      await monitorService.remove(m.id);
      await loadMonitors();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete monitor.'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Endpoint Monitoring</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Automated <span className="font-mono text-xs text-[#124E66]">node-cron</span> checks with Endpoint Reliability Scores and Health Timelines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadMonitors}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            New Monitor
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-ink-muted">Loading monitors...</div>
      ) : monitors.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No monitors configured"
          description="Monitor a public HTTP/HTTPS endpoint on a schedule to track uptime, latency, and Reliability Score."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Create First Monitor
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {monitors.map((m) => {
            const scoreColors = getScoreColorClasses(m.reliabilityScore);
            const isBusy = busyId === m.id;
            return (
              <div
                key={m.id}
                className="rounded-xl border card-elevated p-5 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <MethodBadge method={m.method} />
                        <Link
                          to={`/monitoring/${m.id}`}
                          className="text-sm font-semibold text-ink hover:text-[#124E66] transition-colors truncate"
                        >
                          {m.name}
                        </Link>
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink-muted truncate" title={m.url}>
                        {truncateUrl(m.url, 56)}
                      </p>
                    </div>
                    <MonitorStateBadge status={m.status} currentState={m.currentState} />
                  </div>

                  {/* monitor stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="rounded-lg border border-line bg-[#F3F6F4] px-3 py-2">
                      <p className="text-[10px] text-ink-subtle uppercase">Reliability</p>
                      <p className={`mt-0.5 font-mono font-semibold tabular-nums ${scoreColors.text}`}>
                        {m.reliabilityScore !== null ? `${m.reliabilityScore}/100` : 'Calibrating'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-[#F3F6F4] px-3 py-2">
                      <p className="text-[10px] text-ink-subtle uppercase">Latency</p>
                      <p className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                        {formatDuration(m.lastResponseTimeMs)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-[#F3F6F4] px-3 py-2">
                      <p className="text-[10px] text-ink-subtle uppercase">Interval</p>
                      <p className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                        Every {m.intervalMinutes}m
                      </p>
                    </div>
                    <div className="rounded-lg border border-line bg-[#F3F6F4] px-3 py-2">
                      <p className="text-[10px] text-ink-subtle uppercase">Last Check</p>
                      <p className="mt-0.5 font-mono text-ink-muted truncate">
                        {formatRelativeTime(m.lastCheckedAt)}
                      </p>
                    </div>
                  </div>

                  {/* mini timeline */}
                  <HealthTimeline
                    checks={m.recentChecks || []}
                    intervalMinutes={m.intervalMinutes}
                    compact
                  />
                </div>

                {/* buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <Link to={`/monitoring/${m.id}`}>
                    <Button variant="ghost" size="sm">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Inspect Timeline
                    </Button>
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleRunNow(m)}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                      Run
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleTogglePause(m)}
                    >
                      {m.status === 'paused' ? (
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
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(m)}
                      className="rounded-lg p-2 text-ink-subtle hover:bg-rose-50 hover:text-rose-600 cursor-pointer disabled:opacity-50"
                      aria-label="Delete monitor"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* create modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Endpoint Monitor"
        description="EndpointX will validate the URL for SSRF safety and schedule recurring checks."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <Input
            label="Monitor name"
            placeholder="JSONPlaceholder Health"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Target URL (HTTP/HTTPS only)"
            placeholder="https://jsonplaceholder.typicode.com/posts/1"
            value={form.url}
            onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-muted">HTTP Method</label>
              <select
                value={form.method}
                onChange={(e) => setForm((p) => ({ ...p, method: e.target.value }))}
                className="w-full h-10 rounded-lg border border-line bg-elevated px-3 font-mono text-sm text-ink focus:border-[#124E66] focus:outline-none"
              >
                {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-ink-muted">Check Interval</label>
              <select
                value={form.intervalMinutes}
                onChange={(e) => setForm((p) => ({ ...p, intervalMinutes: Number(e.target.value) }))}
                className="w-full h-10 rounded-lg border border-line bg-elevated px-3 text-sm text-ink focus:border-[#124E66] focus:outline-none"
              >
                {INTERVAL_OPTIONS.map((min) => (
                  <option key={min} value={min}>
                    Every {min} minute{min === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Slow threshold (ms)"
              type="number"
              min={100}
              max={10000}
              value={form.slowThresholdMs}
              onChange={(e) => setForm((p) => ({ ...p, slowThresholdMs: e.target.value }))}
            />
            <Input
              label="Expected status codes"
              placeholder="200, 201, 204"
              value={form.expectedCodes}
              onChange={(e) => setForm((p) => ({ ...p, expectedCodes: e.target.value }))}
            />
          </div>

          <div className="rounded-lg border border-line bg-[#F3F6F4] p-3 text-[11px] text-ink-muted">
            Note: Scheduled monitoring runs in-process using <span className="font-mono text-[#124E66]">node-cron</span>. If the server stops or sleeps, gaps appear in the Health Timeline.
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create Monitor
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
