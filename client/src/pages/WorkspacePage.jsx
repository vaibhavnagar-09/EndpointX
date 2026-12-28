import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Copy,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { StatusBadge } from '../components/common/Badges.jsx';
import { KeyValueEditor } from '../components/tester/KeyValueEditor.jsx';
import { requestService } from '../services/requestService.js';
import { collectionService } from '../services/collectionService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import { formatBytes, formatDuration } from '../utils/formatters.js';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const METHOD_TEXT_COLOR = {
  GET: 'text-emerald-700',
  POST: 'text-[#124E66]',
  PUT: 'text-amber-600',
  PATCH: 'text-violet-700',
  DELETE: 'text-rose-600',
};

const EMPTY_ROW = { key: '', value: '', enabled: true };

function normalizeRows(list = []) {
  if (!Array.isArray(list) || list.length === 0) return [{ ...EMPTY_ROW }];
  return list.map((r) => ({
    key: r.key || '',
    value: r.redacted ? '' : r.value || '',
    enabled: r.enabled !== false,
  }));
}

export function WorkspacePage() {
  const location = useLocation();
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/posts/1');
  const [headers, setHeaders] = useState([{ key: 'Accept', value: 'application/json', enabled: true }]);
  const [queryParams, setQueryParams] = useState([{ ...EMPTY_ROW }]);
  const [body, setBody] = useState('{\n  "title": "EndpointX test",\n  "completed": true\n}');
  const [savedRequestId, setSavedRequestId] = useState(null);
  const [reqTab, setReqTab] = useState('params');
  const [resTab, setResTab] = useState('body');

  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState(null);
  const [execError, setExecError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [jsonError, setJsonError] = useState('');

  // save modal state
  const [saveOpen, setSaveOpen] = useState(false);
  const [collections, setCollections] = useState([]);
  const [saveName, setSaveName] = useState('');
  const [saveCollectionId, setSaveCollectionId] = useState('');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [saveError, setSaveError] = useState('');

  // load request when coming from collections or history
  useEffect(() => {
    const preset = location.state?.preset;
    if (!preset) return;
    setMethod(preset.method || 'GET');
    setUrl(preset.url || '');
    setHeaders(normalizeRows(preset.headers || preset.requestHeaders));
    setQueryParams(normalizeRows(preset.queryParams));
    if (typeof preset.body === 'string') {
      setBody(preset.body);
    } else if (typeof preset.requestBodyPreview === 'string') {
      setBody(preset.requestBodyPreview);
    }
    setSavedRequestId(preset.savedRequestId || (preset.collectionId ? preset.id : null));
    setSaveName(preset.name || '');
    setResponse(null);
    setExecError(null);
    setJsonError('');
  }, [location.state]);

  function handleBeautifyJson() {
    setJsonError('');
    if (!body.trim()) return;
    try {
      const parsed = JSON.parse(body);
      setBody(JSON.stringify(parsed, null, 2));
    } catch {
      setJsonError('Invalid JSON syntax — check commas, quotes, and brackets.');
    }
  }

  async function handleSend(e) {
    e?.preventDefault();
    setExecError(null);
    setJsonError('');

    const cleanUrl = url.trim();
    if (!cleanUrl) {
      setExecError({ code: 'INVALID_URL', message: 'Please enter a target URL.' });
      return;
    }

    if (method !== 'GET' && body.trim()) {
      try {
        JSON.parse(body);
      } catch {
        setReqTab('body');
        setJsonError('Request body must be valid JSON before sending.');
        return;
      }
    }

    const activeHeaders = headers.filter((h) => h.key.trim().length > 0);
    const activeParams = queryParams.filter((p) => p.key.trim().length > 0);

    setSending(true);
    try {
      const result = await requestService.execute({
        method,
        url: cleanUrl,
        headers: activeHeaders,
        queryParams: activeParams,
        body: method === 'GET' ? undefined : body.trim() || undefined,
        savedRequestId: savedRequestId || undefined,
      });
      setResponse(result.response);
      setResTab('body');
    } catch (err) {
      const code = err?.response?.data?.error?.code || 'REQUEST_ERROR';
      const message = getApiErrorMessage(err, 'Failed to execute HTTP request.');
      setResponse(null);
      setExecError({ code, message });
    } finally {
      setSending(false);
    }
  }

  async function openSaveModal() {
    setSaveError('');
    setSaveMsg('');
    setSaveOpen(true);
    try {
      const list = await collectionService.list();
      setCollections(list);
      if (list.length > 0 && !saveCollectionId) {
        setSaveCollectionId(list[0].id);
      }
    } catch (err) {
      setSaveError(getApiErrorMessage(err, 'Could not load collections.'));
    }
  }

  async function handleSaveRequest(e) {
    e.preventDefault();
    setSaveError('');
    if (!saveName.trim()) {
      setSaveError('Please give this request a name.');
      return;
    }
    if (!url.trim()) {
      setSaveError('Target URL cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      let targetCollectionId = saveCollectionId;
      if (!targetCollectionId) {
        if (!newCollectionName.trim()) {
          setSaveError('Select an existing collection or enter a new collection name.');
          setSaving(false);
          return;
        }
        const created = await collectionService.create({ name: newCollectionName.trim() });
        targetCollectionId = created.id;
        setCollections((prev) => [created, ...prev]);
        setSaveCollectionId(created.id);
        setNewCollectionName('');
      }

      const payload = {
        collectionId: targetCollectionId,
        name: saveName.trim(),
        method,
        url: url.trim(),
        headers: headers.filter((h) => h.key.trim()),
        queryParams: queryParams.filter((p) => p.key.trim()),
        body: method === 'GET' ? '' : body,
      };

      const saved = await collectionService.saveRequest(payload);
      setSavedRequestId(saved.id);
      setSaveMsg('Request saved to collection.');
      setTimeout(() => {
        setSaveOpen(false);
        setSaveMsg('');
      }, 650);
    } catch (err) {
      setSaveError(getApiErrorMessage(err, 'Failed to save request.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyBody() {
    if (!response) return;
    const text =
      response.isJson ? JSON.stringify(response.body, null, 2) : String(response.body ?? '');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  const formattedResponseBody = response
    ? response.isJson
      ? JSON.stringify(response.body, null, 2)
      : String(response.body ?? '')
    : '';

  const responseHeaderEntries = response ? Object.entries(response.headers || {}) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">API Testing Workspace</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Requests execute via the SSRF-hardened backend proxy with automatic header redaction in history.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={openSaveModal}>
          <BookmarkPlus className="h-4 w-4" />
          Save to Collection
        </Button>
      </div>

      {/* request box */}
      <div className="card-elevated rounded-2xl overflow-hidden">
        <form onSubmit={handleSend} className="p-4 border-b border-line">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex flex-1 rounded-lg border border-line bg-elevated overflow-hidden focus-within:border-[#124E66] focus-within:ring-2 focus-within:ring-[#124E66]/15">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className={`h-10 bg-[#F3F6F4] border-r border-line px-3 font-mono text-xs font-bold focus:outline-none cursor-pointer ${METHOD_TEXT_COLOR[method]}`}
                aria-label="HTTP method"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m} className="bg-surface text-ink">
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://api.example.com/v1/resource"
                className="flex-1 h-10 bg-transparent px-3.5 font-mono text-xs sm:text-sm text-ink placeholder:text-ink-subtle focus:outline-none min-w-0"
              />
            </div>
            <Button type="submit" loading={sending} className="sm:w-32 shrink-0">
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send'}
            </Button>
          </div>
        </form>

        {/* tabs */}
        <div className="flex items-center gap-1 border-b border-line bg-[#F3F6F4] px-4">
          {[
            { id: 'params', label: 'Query Params', count: queryParams.filter((r) => r.key.trim()).length },
            { id: 'headers', label: 'Headers', count: headers.filter((r) => r.key.trim()).length },
            { id: 'body', label: 'Body (JSON)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReqTab(tab.id)}
              className={`relative px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                reqTab === tab.id ? 'text-[#124E66]' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span className="ml-1.5 rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-[#124E66]">
                  {tab.count}
                </span>
              )}
              {reqTab === tab.id && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#124E66]" />
              )}
            </button>
          ))}
        </div>

        <div className="p-4">
          {reqTab === 'params' && (
            <KeyValueEditor
              items={queryParams}
              onChange={setQueryParams}
              keyPlaceholder="page"
              valuePlaceholder="1"
            />
          )}

          {reqTab === 'headers' && (
            <div className="space-y-2.5">
              <KeyValueEditor
                items={headers}
                onChange={setHeaders}
                keyPlaceholder="Authorization"
                valuePlaceholder="Bearer <token> (redacted in history)"
              />
              <p className="text-[11px] text-ink-subtle">
                Sensitive headers (Authorization, Cookie, X-API-Key, tokens) are automatically masked in saved execution history.
              </p>
            </div>
          )}

          {reqTab === 'body' && (
            <div className="space-y-2.5">
              {method === 'GET' ? (
                <div className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-xs text-ink-subtle">
                  GET requests do not send a request body. Switch to POST, PUT, PATCH, or DELETE to attach JSON.
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-ink-muted">JSON Request Payload</span>
                    <button
                      type="button"
                      onClick={handleBeautifyJson}
                      className="inline-flex items-center gap-1 rounded-md border border-line bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3 text-[#124E66]" />
                      Format JSON
                    </button>
                  </div>
                  <textarea
                    value={body}
                    onChange={(e) => {
                      setBody(e.target.value);
                      setJsonError('');
                    }}
                    rows={8}
                    spellCheck={false}
                    placeholder='{\n  "key": "value"\n}'
                    className="w-full rounded-xl border border-[#D3D9D4] bg-[#212A31] p-4 font-mono text-xs text-slate-100 placeholder:text-[#647A80] leading-relaxed focus:border-[#124E66] focus:ring-4 focus:ring-[#124E66]/15 focus:outline-none resize-y"
                  />
                  {jsonError && (
                    <p className="flex items-center gap-1.5 text-xs text-rose-600">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {jsonError}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* error message */}
      {execError && (
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            execError.code === 'SSRF_BLOCKED'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {execError.code === 'SSRF_BLOCKED' ? (
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
          )}
          <div>
            <p className="text-xs font-mono uppercase tracking-wider opacity-80">
              {execError.code}
            </p>
            <p className="mt-0.5 text-sm">{execError.message}</p>
          </div>
        </div>
      )}

      {/* response box */}
      <div className="card-elevated rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-ink">Response</h2>
            {response && (
              <>
                <StatusBadge statusCode={response.statusCode} />
                {response.statusText && (
                  <span className="text-xs font-mono text-ink-muted hidden sm:inline">
                    {response.statusText}
                  </span>
                )}
              </>
            )}
          </div>

          {response && (
            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <span className="text-ink-muted">
                Time: <strong className="text-[#124E66]">{formatDuration(response.responseTimeMs)}</strong>
              </span>
              <span className="text-ink-muted">
                Size:{' '}
                <strong className="text-ink">
                  {response.truncated
                    ? `${formatBytes(response.responseSizeBytes)} preview`
                    : formatBytes(response.responseSizeBytes)}
                </strong>
                {response.truncated && response.declaredSizeBytes && (
                  <span className="ml-1 text-ink-subtle">
                    (of ~{formatBytes(response.declaredSizeBytes)})
                  </span>
                )}
              </span>
              {response.truncated && (
                <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 font-sans">
                  Truncated
                </span>
              )}
              {response.redirectsFollowed > 0 && (
                <span className="text-amber-700">
                  {response.redirectsFollowed} redirect(s)
                </span>
              )}
              <button
                type="button"
                onClick={handleCopyBody}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-elevated px-2.5 py-1 font-sans text-[11px] font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        {!response ? (
          <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
            <Terminal className="h-7 w-7 text-ink-subtle mb-2.5" />
            <p className="text-sm font-medium text-ink-muted">
              {sending ? 'Waiting for target endpoint...' : 'Send a request to inspect the response'}
            </p>
            <p className="mt-1 text-xs text-ink-subtle">
              Try clicking Send with the pre-filled public test endpoint above.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1 border-b border-line bg-[#F3F6F4] px-4">
              {[
                { id: 'body', label: response.isJson ? 'Body (JSON)' : 'Body (Raw)' },
                { id: 'headers', label: 'Response Headers', count: responseHeaderEntries.length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setResTab(tab.id)}
                  className={`relative px-3.5 py-2.5 text-xs font-medium cursor-pointer ${
                    resTab === tab.id ? 'text-[#124E66]' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                  {tab.count !== undefined && (
                    <span className="ml-1.5 rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-[#124E66]">
                      {tab.count}
                    </span>
                  )}
                  {resTab === tab.id && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#124E66]" />
                  )}
                </button>
              ))}
            </div>

            {resTab === 'body' ? (
              <div>
                {response.truncated && (
                  <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      Response exceeded <strong>2 MB</strong>. Showing the first{' '}
                      <strong>{formatBytes(response.responseSizeBytes)}</strong> safely so server memory stays protected.
                    </span>
                  </div>
                )}
                <pre className="max-h-[420px] overflow-auto bg-[#212A31] p-5 font-mono text-xs leading-relaxed text-emerald-300 whitespace-pre-wrap break-words">
                  {formattedResponseBody || '(Empty response body)'}
                </pre>
              </div>
            ) : (
              <div className="max-h-[420px] overflow-auto divide-y divide-line">
                {responseHeaderEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-1 sm:gap-4 px-4 py-2.5 text-xs font-mono"
                  >
                    <span className="text-[#124E66] truncate">{key}</span>
                    <span className="text-ink-muted break-all">{value}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* save modal */}
      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Save Request to Collection"
        description="Organize this configuration so you can reuse or edit it anytime."
      >
        <form onSubmit={handleSaveRequest} className="space-y-4">
          {saveError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {saveError}
            </div>
          )}
          {saveMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {saveMsg}
            </div>
          )}

          <Input
            label="Request name"
            placeholder="Get sample post"
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-muted">Collection</label>
            <select
              value={saveCollectionId}
              onChange={(e) => setSaveCollectionId(e.target.value)}
              className="w-full h-10 rounded-lg border border-line bg-elevated px-3 text-sm text-ink focus:border-[#124E66] focus:outline-none"
            >
              <option value="">+ Create a new collection</option>
              {collections.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>

          {!saveCollectionId && (
            <Input
              label="New collection name"
              placeholder="Core REST APIs"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setSaveOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
