import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Wrench, UserCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type {
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceTicket,
  Resource,
  User,
} from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

export function MaintenancePage() {
  const { isStaffOrAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [resourceId, setResourceId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<MaintenancePriority>('medium');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Manage ticket modal (staff/admin)
  const [manageTicket, setManageTicket] = useState<MaintenanceTicket | null>(null);
  const [nextStatus, setNextStatus] = useState<MaintenanceStatus>('in_progress');
  const [assignedTo, setAssignedTo] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const requests: Promise<any>[] = [
        api.get(`/maintenance?${params.toString()}`),
        api.get('/resources'),
      ];
      if (isStaffOrAdmin) {
        requests.push(api.get('/auth/staff'));
      }

      const [mRes, rRes, sRes] = await Promise.all(requests);
      setTickets(mRes.data.tickets);
      setResources(rRes.data.resources.filter((r: Resource) => !r.isArchived));
      if (sRes) setStaffList(sRes.data.users);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load maintenance tickets.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter, isStaffOrAdmin]);

  useEffect(() => {
    const reportId = searchParams.get('report');
    if (reportId && resources.length > 0) {
      setResourceId(reportId);
      setReportOpen(true);
      setSearchParams({});
    }
  }, [searchParams, resources]);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await api.post('/maintenance', {
        resourceId,
        title,
        description,
        priority,
      });
      setReportOpen(false);
      setTitle('');
      setDescription('');
      setPriority('medium');
      fetchData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to report issue.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openManageModal = (ticket: MaintenanceTicket) => {
    setManageTicket(ticket);
    setNextStatus(ticket.status);
    setAssignedTo(ticket.assignedTo?._id || '');
    setResolutionNotes(ticket.resolutionNotes || '');
    setFormError('');
  };

  const handleUpdateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manageTicket) return;
    setFormError('');
    setSubmitting(true);
    try {
      await api.patch(`/maintenance/${manageTicket._id}`, {
        status: nextStatus,
        assignedTo: assignedTo || null,
        resolutionNotes,
      });
      setManageTicket(null);
      fetchData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to update ticket.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#231b36]">
            Maintenance &amp; Issue Tracking
          </h1>
          <p className="text-sm text-[#7f7597]">
            Report damaged equipment, assign technicians, and track resolution history.
          </p>
        </div>

        <button
          onClick={() => {
            if (!resourceId && resources[0]) setResourceId(resources[0]._id);
            setFormError('');
            setReportOpen(true);
          }}
          className="lab-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Report Issue
        </button>
      </div>

      {/* Filter Bar */}
      <div className="lab-card p-4 flex flex-wrap items-center gap-1.5">
        {['all', 'open', 'in_progress', 'resolved', 'closed'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-purple-50 text-[#5b4f73] hover:bg-purple-100'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {error && (
        <div className="lab-card p-4 bg-rose-50 border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 bg-white/70 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="lab-card p-8">
          <EmptyState message="None — no maintenance tickets match this filter" />
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div
              key={t._id}
              className="lab-card p-5 flex flex-wrap items-start justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1 min-w-[240px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                    {t.resource?.code}
                  </span>
                  <h3 className="font-bold text-sm text-[#231b36]">{t.title}</h3>
                  <StatusBadge value={t.priority} />
                  <StatusBadge value={t.status} />
                </div>

                <p className="text-xs text-[#5b4f73]">{t.description}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#7f7597] pt-1">
                  <span>
                    Equipment: <strong className="text-[#231b36]">{t.resource?.name}</strong>
                  </span>
                  <span>Reported by {t.reportedBy?.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-purple-500" />
                    {t.assignedTo ? `Assigned to ${t.assignedTo.name}` : 'Unassigned'}
                  </span>
                </div>

                {t.resolutionNotes && (
                  <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-xl px-3 py-1.5 mt-2">
                    Resolution: {t.resolutionNotes}
                  </p>
                )}
              </div>

              {isStaffOrAdmin && (
                <button
                  onClick={() => openManageModal(t)}
                  className="lab-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5" /> Update Ticket
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Report Issue Modal */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Equipment Issue"
        subtitle="Reporting an issue automatically pauses new reservations on the resource."
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {formError}
          </div>
        )}
        <form onSubmit={handleReportSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Resource
            </label>
            <select
              required
              value={resourceId}
              onChange={(e) => setResourceId(e.target.value)}
              className="lab-input"
            >
              <option value="">Select equipment...</option>
              {resources.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Issue Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. HDMI port loose"
                className="lab-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as MaintenancePriority)}
                className="lab-input"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe symptoms, error messages, or physical damage..."
              className="lab-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="lab-btn-secondary px-4 py-2 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="lab-btn-primary px-5 py-2 text-xs cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Ticket Modal */}
      <Modal
        open={Boolean(manageTicket)}
        onClose={() => setManageTicket(null)}
        title="Update Maintenance Ticket"
        subtitle={
          manageTicket
            ? `${manageTicket.resource?.name} (${manageTicket.resource?.code})`
            : ''
        }
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {formError}
          </div>
        )}
        <form onSubmit={handleUpdateTicket} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Ticket Status
              </label>
              <select
                value={nextStatus}
                onChange={(e) =>
                  setNextStatus(e.target.value as MaintenanceStatus)
                }
                className="lab-input"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Assign Technician
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="lab-input"
              >
                <option value="">Unassigned</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Resolution Notes
            </label>
            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="Document parts replaced, calibration performed, or test results..."
              className="lab-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setManageTicket(null)}
              className="lab-btn-secondary px-4 py-2 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="lab-btn-primary px-5 py-2 text-xs cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Ticket'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
