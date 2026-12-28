import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  FolderPlus,
  Pencil,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Input } from '../components/common/Input.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { EmptyState } from '../components/common/StatCard.jsx';
import { MethodBadge } from '../components/common/Badges.jsx';
import { collectionService } from '../services/collectionService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import { truncateUrl } from '../utils/formatters.js';

const COLOR_SWATCHES = ['#124E66', '#212A31', '#748D92', '#0F766E', '#B45309', '#BE123C'];

export function CollectionsPage() {
  const navigate = useNavigate();
  const [collections, setCollections] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Collection modal
  const [colModalOpen, setColModalOpen] = useState(false);
  const [editingCol, setEditingCol] = useState(null);
  const [colForm, setColForm] = useState({ name: '', description: '', color: '#124E66' });
  const [colSaving, setColSaving] = useState(false);
  const [colError, setColError] = useState('');

  // Edit request modal
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [editingReq, setEditingReq] = useState(null);
  const [reqForm, setReqForm] = useState({ name: '', method: 'GET', url: '', collectionId: '' });
  const [reqSaving, setReqSaving] = useState(false);

  const loadCollections = useCallback(async () => {
    setError('');
    try {
      const list = await collectionService.list();
      setCollections(list);
      if (list.length > 0 && !list.some((c) => c.id === selectedId)) {
        setSelectedId(list[0].id);
      } else if (list.length === 0) {
        setSelectedId(null);
        setRequests([]);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load collections.'));
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  const loadRequests = useCallback(async (colId) => {
    if (!colId) {
      setRequests([]);
      return;
    }
    try {
      const list = await collectionService.listRequests(colId);
      setRequests(list);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load saved requests.'));
    }
  }, []);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    loadRequests(selectedId);
  }, [selectedId, loadRequests]);

  function openCreateCollection() {
    setEditingCol(null);
    setColForm({ name: '', description: '', color: '#124E66' });
    setColError('');
    setColModalOpen(true);
  }

  function openEditCollection(col) {
    setEditingCol(col);
    setColForm({
      name: col.name,
      description: col.description || '',
      color: col.color || '#124E66',
    });
    setColError('');
    setColModalOpen(true);
  }

  async function handleSaveCollection(e) {
    e.preventDefault();
    setColError('');
    if (!colForm.name.trim()) {
      setColError('Collection name is required.');
      return;
    }
    setColSaving(true);
    try {
      if (editingCol) {
        await collectionService.update(editingCol.id, colForm);
      } else {
        const created = await collectionService.create(colForm);
        setSelectedId(created.id);
      }
      setColModalOpen(false);
      await loadCollections();
    } catch (err) {
      setColError(getApiErrorMessage(err, 'Could not save collection.'));
    } finally {
      setColSaving(false);
    }
  }

  async function handleDeleteCollection(col) {
    if (!window.confirm(`Delete collection "${col.name}" and all its saved requests?`)) return;
    try {
      await collectionService.remove(col.id);
      if (selectedId === col.id) setSelectedId(null);
      await loadCollections();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete collection.'));
    }
  }

  function openEditRequest(req) {
    setEditingReq(req);
    setReqForm({
      name: req.name,
      method: req.method,
      url: req.url,
      collectionId: req.collectionId?._id || req.collectionId || selectedId,
    });
    setReqModalOpen(true);
  }

  async function handleUpdateRequest(e) {
    e.preventDefault();
    if (!editingReq) return;
    setReqSaving(true);
    try {
      await collectionService.updateRequest(editingReq.id, reqForm);
      setReqModalOpen(false);
      await Promise.all([loadRequests(selectedId), loadCollections()]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not update request.'));
    } finally {
      setReqSaving(false);
    }
  }

  async function handleDeleteRequest(req) {
    if (!window.confirm(`Delete saved request "${req.name}"?`)) return;
    try {
      await collectionService.deleteRequest(req.id);
      await Promise.all([loadRequests(selectedId), loadCollections()]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete request.'));
    }
  }

  function handleOpenInWorkspace(req) {
    navigate('/workspace', {
      state: {
        preset: {
          ...req,
          savedRequestId: req.id,
        },
      },
    });
  }

  const selectedCol = collections.find((c) => c.id === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Collections</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Organize saved API requests into private per-user collections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/workspace')}>
            <Plus className="h-4 w-4" />
            New Request
          </Button>
          <Button size="sm" onClick={openCreateCollection}>
            <FolderPlus className="h-4 w-4" />
            New Collection
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-ink-muted py-12 text-center">Loading collections...</div>
      ) : collections.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No collections yet"
          description="Create your first collection to group related API endpoints for fast testing."
          action={
            <Button size="sm" onClick={openCreateCollection}>
              <FolderPlus className="h-4 w-4" />
              Create Collection
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-5">
          {/* collections list */}
          <div className="rounded-xl border border-line bg-surface divide-y divide-line overflow-hidden h-fit">
            {collections.map((col) => {
              const active = col.id === selectedId;
              return (
                <div
                  key={col.id}
                  onClick={() => setSelectedId(col.id)}
                  className={`flex items-start justify-between gap-2 px-4 py-3.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#124E66]/10 border-l-2 border-l-[#124E66]'
                      : 'hover:bg-[#F3F6F4] border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: col.color || '#124E66' }}
                      />
                      <p className="truncate text-sm font-medium text-ink">{col.name}</p>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-subtle">
                      {col.requestCount} saved request{col.requestCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditCollection(col);
                      }}
                      className="rounded p-1 text-ink-subtle hover:bg-elevated hover:text-ink cursor-pointer"
                      aria-label="Edit collection"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCollection(col);
                      }}
                      className="rounded p-1 text-ink-subtle hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete collection"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* saved requests */}
          <div className="card-elevated rounded-2xl overflow-hidden">
            <div className="border-b border-line px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">{selectedCol?.name}</h2>
                {selectedCol?.description && (
                  <p className="mt-0.5 text-xs text-ink-muted">{selectedCol.description}</p>
                )}
              </div>
              <Button variant="secondary" size="sm" onClick={() => navigate('/workspace')}>
                Add via Workspace
              </Button>
            </div>

            {requests.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-medium text-ink-muted">No requests in this collection</p>
                <p className="mt-1 text-xs text-ink-subtle">
                  Open the API Testing Workspace and click Save to Collection.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-line">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F3F6F4] transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2.5">
                        <MethodBadge method={req.method} />
                        <span className="truncate text-sm font-medium text-ink">{req.name}</span>
                      </div>
                      <p className="truncate font-mono text-xs text-ink-muted">
                        {truncateUrl(req.url, 72)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleOpenInWorkspace(req)}
                      >
                        <Play className="h-3.5 w-3.5" />
                        Open
                      </Button>
                      <button
                        type="button"
                        onClick={() => openEditRequest(req)}
                        className="rounded-lg p-2 text-ink-subtle hover:bg-elevated hover:text-ink cursor-pointer"
                        aria-label="Edit request"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(req)}
                        className="rounded-lg p-2 text-ink-subtle hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete request"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* collection modal */}
      <Modal
        open={colModalOpen}
        onClose={() => setColModalOpen(false)}
        title={editingCol ? 'Edit Collection' : 'New Collection'}
      >
        <form onSubmit={handleSaveCollection} className="space-y-4">
          {colError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {colError}
            </div>
          )}
          <Input
            label="Collection name"
            placeholder="Auth & Users API"
            value={colForm.name}
            onChange={(e) => setColForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Input
            label="Description (optional)"
            placeholder="Core endpoints for user onboarding"
            value={colForm.description}
            onChange={(e) => setColForm((p) => ({ ...p, description: e.target.value }))}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-muted">Color tag</label>
            <div className="flex items-center gap-2">
              {COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColForm((p) => ({ ...p, color: hex }))}
                  className={`h-7 w-7 rounded-full cursor-pointer transition-transform ${
                    colForm.color === hex ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-white' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setColModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={colSaving}>
              {editingCol ? 'Save Changes' : 'Create Collection'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* request edit modal */}
      <Modal
        open={reqModalOpen}
        onClose={() => setReqModalOpen(false)}
        title="Edit Saved Request"
      >
        <form onSubmit={handleUpdateRequest} className="space-y-4">
          <Input
            label="Request name"
            value={reqForm.name}
            onChange={(e) => setReqForm((p) => ({ ...p, name: e.target.value }))}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-muted">Method</label>
            <select
              value={reqForm.method}
              onChange={(e) => setReqForm((p) => ({ ...p, method: e.target.value }))}
              className="w-full h-10 rounded-lg border border-line bg-elevated px-3 font-mono text-sm text-ink focus:border-[#124E66] focus:outline-none"
            >
              {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="URL"
            value={reqForm.url}
            onChange={(e) => setReqForm((p) => ({ ...p, url: e.target.value }))}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-muted">Collection</label>
            <select
              value={reqForm.collectionId}
              onChange={(e) => setReqForm((p) => ({ ...p, collectionId: e.target.value }))}
              className="w-full h-10 rounded-lg border border-line bg-elevated px-3 text-sm text-ink focus:border-[#124E66] focus:outline-none"
            >
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setReqModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={reqSaving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
