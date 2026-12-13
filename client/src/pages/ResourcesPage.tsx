import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  History,
  Pencil,
  Archive,
  MapPin,
  CalendarPlus,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type {
  ActivityLog,
  Booking,
  MaintenanceTicket,
  Resource,
  ResourceCategory,
  ResourceCondition,
} from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

const CATEGORIES: ResourceCategory[] = [
  'Laptop & Desktop',
  'Projector',
  'Dev Board',
  'Lab Instrument',
  'Camera & AV',
  'Conference Room',
];

const CONDITIONS: ResourceCondition[] = ['excellent', 'good', 'fair', 'damaged'];

export function ResourcesPage() {
  const { isStaffOrAdmin } = useAuth();
  const navigate = useNavigate();

  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [includeArchived, setIncludeArchived] = useState(false);

  // Add / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('Laptop & Desktop');
  const [condition, setCondition] = useState<ResourceCondition>('excellent');
  const [location, setLocation] = useState('');
  const [specs, setSpecs] = useState('');
  const [description, setDescription] = useState('');

  // History modal
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [historyBookings, setHistoryBookings] = useState<Booking[]>([]);
  const [historyMaintenance, setHistoryMaintenance] = useState<MaintenanceTicket[]>([]);
  const [historyLogs, setHistoryLogs] = useState<ActivityLog[]>([]);

  const fetchResources = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (includeArchived) params.set('includeArchived', 'true');

      const res = await api.get(`/resources?${params.toString()}`);
      setResources(res.data.resources);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load resources.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, [categoryFilter, statusFilter, includeArchived]);

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setCode('');
    setCategory('Laptop & Desktop');
    setCondition('excellent');
    setLocation('');
    setSpecs('');
    setDescription('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (res: Resource) => {
    setEditing(res);
    setName(res.name);
    setCode(res.code);
    setCategory(res.category);
    setCondition(res.condition);
    setLocation(res.location);
    setSpecs(res.specs);
    setDescription(res.description);
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        name,
        code,
        category,
        condition,
        location,
        specs,
        description,
      };
      if (editing) {
        await api.patch(`/resources/${editing._id}`, payload);
      } else {
        await api.post('/resources', payload);
      }
      setFormOpen(false);
      fetchResources();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save resource.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (res: Resource) => {
    if (!window.confirm(`Archive "${res.name}" (${res.code})? Historical records will be preserved.`)) {
      return;
    }
    try {
      await api.delete(`/resources/${res._id}`);
      fetchResources();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to archive resource.');
    }
  };

  const openHistoryModal = async (res: Resource) => {
    setSelectedResource(res);
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const detail = await api.get(`/resources/${res._id}`);
      setHistoryBookings(detail.data.bookings);
      setHistoryMaintenance(detail.data.maintenanceTickets);
      setHistoryLogs(detail.data.history);
    } catch {
      setHistoryBookings([]);
      setHistoryMaintenance([]);
      setHistoryLogs([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#231b36]">
            Shared Resources
          </h1>
          <p className="text-sm text-[#7f7597]">
            Browse lab equipment, check real-time status, and reserve time slots.
          </p>
        </div>

        {isStaffOrAdmin && (
          <button
            onClick={openCreateModal}
            className="lab-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Resource
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="lab-card p-4 flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchResources();
          }}
          className="relative flex-1 min-w-[210px]"
        >
          <Search className="w-4 h-4 text-[#7f7597] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, or lab room..."
            className="lab-input pl-9"
          />
        </form>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="lab-input w-auto min-w-[160px]"
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="lab-input w-auto min-w-[140px]"
        >
          <option value="all">All Statuses</option>
          <option value="available">Available</option>
          <option value="reserved">Reserved</option>
          <option value="in_use">In Use</option>
          <option value="maintenance">Maintenance</option>
        </select>

        <label className="flex items-center gap-2 text-xs font-medium text-[#665b7d] cursor-pointer px-2">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={(e) => setIncludeArchived(e.target.checked)}
            className="accent-purple-600 rounded"
          />
          Show Archived
        </label>
      </div>

      {error && (
        <div className="lab-card p-4 bg-rose-50 border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 bg-white/70 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="lab-card p-8">
          <EmptyState message="None — no resources match your current filters" />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((item) => (
            <div
              key={item._id}
              className={`lab-card p-5 flex flex-col justify-between gap-4 ${
                item.isArchived ? 'opacity-70' : ''
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200/70">
                    {item.code}
                  </span>
                  <StatusBadge value={item.status} />
                </div>

                <div>
                  <h3 className="font-bold text-base text-[#231b36]">
                    {item.name}
                  </h3>
                  <p className="text-xs text-purple-600 font-medium">
                    {item.category}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#7f7597]">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.location}</span>
                </div>

                {item.specs && (
                  <p className="text-xs text-[#665b7d] bg-[#faf7ff] px-3 py-1.5 rounded-xl border border-purple-100/70">
                    {item.specs}
                  </p>
                )}

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-[#7f7597]">
                    Condition: <StatusBadge value={item.condition} />
                  </span>
                  <span className="text-[#7f7597] font-medium">
                    {item.totalBookings} loans
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-purple-100/70">
                {!item.isArchived && item.status !== 'maintenance' && (
                  <button
                    onClick={() => navigate(`/bookings?reserve=${item._id}`)}
                    className="lab-btn-primary flex-1 py-2 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" /> Reserve
                  </button>
                )}
                <button
                  onClick={() => openHistoryModal(item)}
                  className="lab-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1 cursor-pointer"
                  title="View resource history"
                >
                  <History className="w-3.5 h-3.5" /> History
                </button>
                {isStaffOrAdmin && !item.isArchived && (
                  <>
                    <button
                      onClick={() => openEditModal(item)}
                      className="lab-btn-secondary p-2 text-xs cursor-pointer"
                      title="Edit resource"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleArchive(item)}
                      className="lab-btn-secondary p-2 text-xs text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Archive resource"
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.code}` : 'Add New Lab Resource'}
        subtitle="Maintain accurate identification codes and lab locations."
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {formError}
          </div>
        )}
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Equipment Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Epson Projector"
                className="lab-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                ID Code
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. LAB-PROJ-02"
                className="lab-input uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ResourceCategory)}
                className="lab-input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ResourceCondition)}
                className="lab-input"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Lab Location
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. IoT Lab - Room 204"
              className="lab-input"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Key Specs (optional)
            </label>
            <input
              type="text"
              value={specs}
              onChange={(e) => setSpecs(e.target.value)}
              placeholder="e.g. 3600 lm · HDMI · Wireless"
              className="lab-input"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Description (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="lab-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="lab-btn-secondary px-4 py-2 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="lab-btn-primary px-5 py-2 text-xs cursor-pointer"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Resource'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Resource History Modal */}
      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={selectedResource ? `${selectedResource.name} (${selectedResource.code})` : 'Resource History'}
        subtitle="Past reservations, maintenance records, and audit trail."
      >
        {historyLoading ? (
          <p className="text-sm text-[#7f7597] py-6 text-center">
            Loading resource history...
          </p>
        ) : (
          <div className="space-y-5 text-xs">
            <div>
              <h4 className="font-bold text-[#231b36] mb-2">
                Recent Reservations ({historyBookings.length})
              </h4>
              {historyBookings.length === 0 ? (
                <p className="text-[#7f7597]">No reservations recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {historyBookings.map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#faf7ff] border border-purple-100/70"
                    >
                      <div>
                        <p className="font-semibold text-[#231b36]">
                          {b.user?.name} — {b.purpose}
                        </p>
                        <p className="text-[#7f7597]">
                          {new Date(b.startTime).toLocaleString()} →{' '}
                          {new Date(b.endTime).toLocaleString()}
                        </p>
                      </div>
                      <StatusBadge value={b.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="font-bold text-[#231b36] mb-2">
                Maintenance History ({historyMaintenance.length})
              </h4>
              {historyMaintenance.length === 0 ? (
                <p className="text-[#7f7597]">No maintenance tickets reported.</p>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {historyMaintenance.map((m) => (
                    <div
                      key={m._id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[#faf7ff] border border-purple-100/70"
                    >
                      <div>
                        <p className="font-semibold text-[#231b36]">{m.title}</p>
                        <p className="text-[#7f7597]">
                          Reported by {m.reportedBy?.name}
                        </p>
                      </div>
                      <StatusBadge value={m.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {historyLogs.length > 0 && (
              <div>
                <h4 className="font-bold text-[#231b36] mb-2">Audit Log</h4>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {historyLogs.map((l) => (
                    <p key={l._id} className="text-[#665b7d]">
                      <span className="font-semibold">{l.action}</span> —{' '}
                      {l.details} ({new Date(l.timestamp).toLocaleDateString()})
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
