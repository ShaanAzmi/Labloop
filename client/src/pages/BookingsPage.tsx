import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Check,
  X,
  LogOut,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Booking, Resource } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

function toLocalDateTimeInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function BookingsPage() {
  const { user, isStaffOrAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [mineOnly, setMineOnly] = useState(false);

  // New Booking Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [resourceId, setResourceId] = useState('');
  const [startTime, setStartTime] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 60 * 60 * 1000))
  );
  const [endTime, setEndTime] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 3 * 60 * 60 * 1000))
  );
  const [purpose, setPurpose] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Real-time conflict preview
  const [availability, setAvailability] = useState<{
    checked: boolean;
    available: boolean;
    message: string;
  }>({ checked: false, available: true, message: '' });

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (mineOnly) params.set('mine', 'true');

      const [bRes, rRes] = await Promise.all([
        api.get(`/bookings?${params.toString()}`),
        api.get('/resources'),
      ]);
      setBookings(bRes.data.bookings);
      setResources(
        rRes.data.resources.filter(
          (r: Resource) => !r.isArchived && r.status !== 'maintenance'
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter, mineOnly]);

  // Open modal automatically if ?reserve=<resourceId> is passed
  useEffect(() => {
    const reserveId = searchParams.get('reserve');
    if (reserveId && resources.length > 0) {
      setResourceId(reserveId);
      setModalOpen(true);
      setSearchParams({});
    }
  }, [searchParams, resources]);

  // Live availability check
  useEffect(() => {
    if (!modalOpen || !resourceId || !startTime || !endTime) {
      setAvailability({ checked: false, available: true, message: '' });
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get(
          `/bookings/check-availability?resourceId=${resourceId}&startTime=${encodeURIComponent(
            new Date(startTime).toISOString()
          )}&endTime=${encodeURIComponent(new Date(endTime).toISOString())}`
        );
        if (res.data.available) {
          setAvailability({
            checked: true,
            available: true,
            message: 'Time slot is available with no conflicts.',
          });
        } else {
          const c = res.data.conflict;
          setAvailability({
            checked: true,
            available: false,
            message: `Conflict with ${c.bookedBy} (${new Date(
              c.startTime
            ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${new Date(
              c.endTime
            ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
          });
        }
      } catch (err) {
        setAvailability({
          checked: true,
          available: false,
          message: err instanceof Error ? err.message : 'Invalid time window.',
        });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [modalOpen, resourceId, startTime, endTime]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        resourceId,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        purpose,
      });
      setModalOpen(false);
      setPurpose('');
      fetchData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not create reservation.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      fetchData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#231b36]">
            Reservations &amp; Borrowing
          </h1>
          <p className="text-sm text-[#7f7597]">
            Request equipment time slots, approve loans, and track returns.
          </p>
        </div>

        <button
          onClick={() => {
            if (!resourceId && resources[0]) setResourceId(resources[0]._id);
            setFormError('');
            setModalOpen(true);
          }}
          className="lab-btn-primary px-4 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> New Reservation
        </button>
      </div>

      {/* Filter Bar */}
      <div className="lab-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['all', 'pending', 'approved', 'active', 'returned', 'rejected'].map(
            (st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-purple-50 text-[#5b4f73] hover:bg-purple-100'
                }`}
              >
                {st}
              </button>
            )
          )}
        </div>

        {isStaffOrAdmin && (
          <label className="flex items-center gap-2 text-xs font-medium text-[#665b7d] cursor-pointer">
            <input
              type="checkbox"
              checked={mineOnly}
              onChange={(e) => setMineOnly(e.target.checked)}
              className="accent-purple-600 rounded"
            />
            My Reservations Only
          </label>
        )}
      </div>

      {error && (
        <div className="lab-card p-4 bg-rose-50 border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-white/70 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="lab-card p-8">
          <EmptyState message="None — no reservations found for this filter" />
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const isOverdue =
              b.status === 'active' && new Date(b.endTime) < new Date();
            const isOwner = b.user?._id === user?.id;

            return (
              <div
                key={b._id}
                className="lab-card p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-[240px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                      {b.resource?.code}
                    </span>
                    <h3 className="font-bold text-sm text-[#231b36]">
                      {b.resource?.name}
                    </h3>
                    <StatusBadge value={b.status} />
                    {isOverdue && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
                        <Clock className="w-3 h-3" /> Overdue
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#5b4f73]">{b.purpose}</p>

                  <p className="text-xs text-[#7f7597]">
                    Requested by <span className="font-semibold">{b.user?.name}</span>{' '}
                    ({b.user?.role}) ·{' '}
                    {new Date(b.startTime).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    →{' '}
                    {new Date(b.endTime).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {isStaffOrAdmin && b.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleStatusChange(b._id, 'approved')}
                        className="lab-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleStatusChange(b._id, 'rejected')}
                        className="lab-btn-secondary px-3 py-1.5 text-xs text-rose-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}

                  {isStaffOrAdmin && b.status === 'approved' && (
                    <button
                      onClick={() => handleStatusChange(b._id, 'active')}
                      className="lab-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Check Out
                    </button>
                  )}

                  {isStaffOrAdmin && b.status === 'active' && (
                    <button
                      onClick={() => handleStatusChange(b._id, 'returned')}
                      className="lab-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Mark Returned
                    </button>
                  )}

                  {(isOwner || isStaffOrAdmin) &&
                    ['pending', 'approved'].includes(b.status) && (
                      <button
                        onClick={() => handleStatusChange(b._id, 'cancelled')}
                        className="lab-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Reservation Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Reserve Lab Equipment"
        subtitle="Overlapping reservations are automatically detected and prevented."
      >
        {formError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {formError}
          </div>
        )}

        <form onSubmit={handleCreateBooking} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Select Resource
            </label>
            <select
              required
              value={resourceId}
              onChange={(e) => setResourceId(e.target.value)}
              className="lab-input"
            >
              <option value="">Choose equipment...</option>
              {resources.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name} ({r.code}) — {r.location}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                Start Time
              </label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="lab-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
                End Time
              </label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="lab-input"
              />
            </div>
          </div>

          {availability.checked && (
            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                availability.available
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {availability.available ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{availability.message}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#5b4f73] mb-1">
              Purpose / Lab Course
            </label>
            <textarea
              rows={2}
              required
              minLength={3}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Robotics lab sensor calibration session"
              className="lab-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="lab-btn-secondary px-4 py-2 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (availability.checked && !availability.available)}
              className="lab-btn-primary px-5 py-2 text-xs cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
