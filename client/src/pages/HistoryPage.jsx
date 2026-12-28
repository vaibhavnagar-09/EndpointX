import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, Play, Search, Trash2 } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { EmptyState } from '../components/common/StatCard.jsx';
import { MethodBadge, StatusBadge } from '../components/common/Badges.jsx';
import { historyService } from '../services/historyService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import { formatDateTime, formatDuration, truncateUrl } from '../utils/formatters.js';

export function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ method: '', status: '', search: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await historyService.list({
        page,
        limit: 15,
        ...(filters.method ? { method: filters.method } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load request history.'));
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function handleDelete(id) {
    try {
      await historyService.remove(id);
      await loadHistory();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete record.'));
    }
  }

  async function handleClearAll() {
    if (!window.confirm('Clear all request execution history? This cannot be undone.')) return;
    try {
      await historyService.clearAll();
      setPage(1);
      await loadHistory();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not clear history.'));
    }
  }

  function handleReopen(entry) {
    navigate('/workspace', {
      state: {
        preset: {
          method: entry.method,
          url: entry.url,
          requestHeaders: entry.requestHeaders,
          queryParams: entry.queryParams,
          requestBodyPreview: entry.requestBodyPreview,
        },
      },
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Request History</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Past executions retained for 30 days. Sensitive headers are masked and full response bodies are excluded.
          </p>
        </div>
        {pagination.total > 0 && (
          <Button variant="danger" size="sm" onClick={handleClearAll}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear History
          </Button>
        )}
      </div>

      {/* filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter by URL..."
            value={filters.search}
            onChange={(e) => {
              setPage(1);
              setFilters((p) => ({ ...p, search: e.target.value }));
            }}
            className="w-full h-9 rounded-lg border border-line bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-ink-subtle focus:border-[#124E66] focus:outline-none"
          />
        </div>
        <select
          value={filters.method}
          onChange={(e) => {
            setPage(1);
            setFilters((p) => ({ ...p, method: e.target.value }));
          }}
          className="h-9 rounded-lg border border-line bg-surface px-3 text-xs font-mono text-ink focus:border-[#124E66] focus:outline-none"
        >
          <option value="">All methods</option>
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => {
            setPage(1);
            setFilters((p) => ({ ...p, status: e.target.value }));
          }}
          className="h-9 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-[#124E66] focus:outline-none"
        >
          <option value="">All outcomes</option>
          <option value="success">Successful</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-ink-muted">Loading history...</div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={History}
          title="No request history found"
          description="Send HTTP requests from the API Testing Workspace to build your execution timeline."
          action={
            <Button size="sm" onClick={() => navigate('/workspace')}>
              Open Workspace
            </Button>
          }
        />
      ) : (
        <div className="card-elevated rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line bg-[#F3F6F4] text-[11px] uppercase tracking-wider text-ink-subtle">
                <tr>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">URL</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">Executed</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F3F6F4] transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <MethodBadge method={entry.method} />
                    </td>
                    <td className="px-4 py-3 font-mono text-ink max-w-xs">
                      <span title={entry.url}>{truncateUrl(entry.url, 52)}</span>
                      {entry.errorType && entry.errorType !== 'HTTP_ERROR' && (
                        <span className="ml-2 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] text-rose-700">
                          {entry.errorType}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge
                        statusCode={entry.statusCode}
                        fallbackLabel={entry.errorType === 'TIMEOUT' ? 'TIMEOUT' : 'ERR'}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                      {formatDuration(entry.responseTimeMs)}
                    </td>
                    <td className="px-4 py-3 text-ink-muted whitespace-nowrap">
                      {formatDateTime(entry.executedAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleReopen(entry)}
                        >
                          <Play className="h-3 w-3" />
                          Reopen
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDelete(entry.id)}
                          className="rounded-lg p-1.5 text-ink-subtle hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          aria-label="Delete history item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* pagination */}
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-ink-muted">
            <span>
              Page <strong className="text-ink">{pagination.page}</strong> of{' '}
              <strong className="text-ink">{pagination.totalPages}</strong> ({pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
