import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Zap,
  TrendingUp,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  CalendarClock,
  Wrench,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { ActivityLog, AnalyticsData, Booking, Resource } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user, isStaffOrAdmin } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/analytics'),
      api.get('/bookings'),
      api.get('/resources'),
      api.get('/analytics/activity?limit=6'),
    ])
      .then(([aRes, bRes, rRes, lRes]) => {
        setAnalytics(aRes.data.analytics);
        setBookings(bRes.data.bookings);
        setResources(rRes.data.resources);
        setLogs(lRes.data.logs);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 w-64 bg-white/70 rounded-2xl" />
        <div className="grid sm:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white/70 rounded-2xl" />
          ))}
        </div>
        <div className="h-64 bg-white/70 rounded-2xl" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="lab-card p-6 text-rose-700 bg-rose-50 border-rose-200">
        {error || 'Unable to load dashboard analytics.'}
      </div>
    );
  }

  const { summary, mostBorrowed, categoryStats, last7Days } = analytics;
  const activeOrPending = bookings.filter((b) =>
    ['pending', 'approved', 'active'].includes(b.status)
  );
  const returnedToday = bookings.filter((b) => b.status === 'returned').slice(0, 4);
  const maxDailyCount = Math.max(...last7Days.map((d) => d.count), 1);

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-10">
      {/* Greeting Header matching Image 1 */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#665b7d]">{getGreeting()}</p>
          <div className="flex items-center gap-3 mt-0.5">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#231b36]">
              {user?.name}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide bg-purple-100 text-purple-700">
              {user?.role}
            </span>
          </div>
          <p className="text-sm text-[#7f7597] mt-1">{formattedDate}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/resources"
            className="lab-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            Browse Equipment
          </Link>
          <Link
            to="/bookings"
            className="lab-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            + New Reservation
          </Link>
        </div>
      </div>

      {/* 3-Column KPI Cards matching Image 1 */}
      <section className="grid sm:grid-cols-3 gap-5">
        <div className="lab-card p-6 flex flex-col items-center justify-center text-center">
          <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-2">
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-extrabold text-purple-600">
            {summary.activeBookings} active
          </p>
          <p className="text-xs text-[#7f7597] mt-1">
            Checked Out · {summary.pendingBookings} pending
          </p>
        </div>

        <div className="lab-card p-6 flex flex-col items-center justify-center text-center">
          <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
            <Zap className="w-4 h-4" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600">
            {summary.availableResources} / {summary.totalResources}
          </p>
          <p className="text-xs text-[#7f7597] mt-1">Resources Available</p>
        </div>

        <div className="lab-card p-6 flex flex-col items-center justify-center text-center">
          <div className="w-8 h-8 rounded-full bg-purple-50 text-[#231b36] flex items-center justify-center mb-2">
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="text-2xl font-extrabold text-[#231b36]">
            {summary.utilizationRate}%
          </p>
          <p className="text-xs text-[#7f7597] mt-1">
            Current Utilization · {summary.openMaintenance} in repair
          </p>
        </div>
      </section>

      {/* Equipment Spotlight + Active Queue matching Image 1 & 2 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#231b36]">
            Lab Resources Overview
          </h2>
          <Link
            to="/resources"
            className="text-xs font-semibold text-purple-600 hover:text-purple-800 inline-flex items-center gap-1"
          >
            View all {resources.length} resources <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {resources.slice(0, 2).map((item) => {
            const dotsFilled = Math.min(Math.max(Math.round((item.totalBookings / 30) * 10), 2), 10);
            const pct = Math.min(Math.round((item.totalBookings / 30) * 100), 100);
            return (
              <div key={item._id} className="lab-card p-6 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-[#231b36]">
                        {item.name}
                      </h3>
                    </div>
                    <p className="text-xs text-[#7f7597] mt-0.5">
                      {item.code} · {item.location}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-extrabold text-purple-600">
                      {item.totalBookings}
                    </span>
                    <span className="text-xs text-[#7f7597] block">
                      total loans
                    </span>
                  </div>
                </div>

                {/* Dot indicator inspired by Image 1 */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: 10 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-2 rounded-full ${
                          idx < dotsFilled ? 'bg-purple-500' : 'bg-purple-100'
                        }`}
                      />
                    ))}
                    <span className="text-xs font-semibold text-[#7f7597] ml-1.5">
                      {dotsFilled}/10 demand
                    </span>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-purple-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 to-violet-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#7f7597]">
                    <span>{item.category}</span>
                    <StatusBadge value={item.status} />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <Link
                    to={`/bookings?reserve=${item._id}`}
                    className="lab-btn-primary flex-1 py-2 text-xs text-center"
                  >
                    + Reserve Slot
                  </Link>
                  <Link
                    to={`/maintenance?report=${item._id}`}
                    className="lab-btn-secondary px-4 py-2 text-xs text-center"
                  >
                    Report Issue
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Review Banner matching Image 1 */}
        <div className="lab-card p-5 bg-purple-50/60 border-purple-200/70 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-purple-500/25">
              {summary.overdueReturns > 0 ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CalendarClock className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-[#231b36]">
                {summary.overdueReturns > 0
                  ? `${summary.overdueReturns} overdue equipment return(s) need attention`
                  : isStaffOrAdmin
                    ? `${summary.pendingBookings} pending reservation request(s) & ${summary.openMaintenance} open ticket(s)`
                    : 'Track your active reservations and lab equipment status'}
              </p>
              <p className="text-xs text-[#7f7597]">
                Review booking approvals, check-outs, and return logs in one place
              </p>
            </div>
          </div>

          <Link
            to="/bookings"
            className="lab-btn-secondary px-4 py-2 text-xs text-purple-700"
          >
            Open Queue
          </Link>
        </div>
      </section>

      {/* Active Queue & Recent Returns matching Image 2 */}
      <section className="grid md:grid-cols-2 gap-5">
        <div className="lab-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-bold text-[#231b36]">
                Active &amp; Pending Reservations
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200/70">
              {activeOrPending.length} active
            </span>
          </div>

          {activeOrPending.length === 0 ? (
            <EmptyState message="None — no active or pending reservations right now" />
          ) : (
            <div className="space-y-2.5">
              {activeOrPending.slice(0, 4).map((b) => (
                <div
                  key={b._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#faf7ff] border border-purple-100/70"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-semibold text-[#231b36] truncate">
                      {b.resource?.name}
                    </p>
                    <p className="text-xs text-[#7f7597] truncate">
                      {b.user?.name} ·{' '}
                      {new Date(b.startTime).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusBadge value={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lab-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-[#231b36]">
                Recently Returned
              </h3>
            </div>
            <span className="text-xs text-[#7f7597]">
              {returnedToday.length} logged
            </span>
          </div>

          {returnedToday.length === 0 ? (
            <EmptyState message="None — returned equipment logs will appear here" />
          ) : (
            <div className="space-y-2.5">
              {returnedToday.map((b) => (
                <div
                  key={b._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#faf7ff] border border-purple-100/70"
                >
                  <div className="min-w-0 pr-3">
                    <p className="text-sm font-semibold text-[#231b36] truncate">
                      {b.resource?.name}
                    </p>
                    <p className="text-xs text-[#7f7597] truncate">
                      Returned by {b.user?.name}
                    </p>
                  </div>
                  <StatusBadge value="returned" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Analytics Section matching Image 3 */}
      <section className="pt-4 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-purple-600">
            Your Lab Analytics
          </p>
          <h2 className="text-2xl font-extrabold text-[#231b36]">
            Real lab data, honestly shown
          </h2>
          <p className="text-xs text-[#7f7597]">
            Live MongoDB aggregation pipelines — only what&apos;s been logged.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {/* 7-Day Activity Chart matching Image 3 */}
          <div className="lab-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-bold text-[#231b36]">
                Reservations — Last 7 Days
              </h3>
              <span className="text-xs text-[#7f7597]">Daily requests</span>
            </div>

            <div className="h-36 flex items-end justify-between gap-3 px-2">
              {last7Days.map((day) => {
                const heightPct =
                  day.count === 0
                    ? 6
                    : Math.max(Math.round((day.count / maxDailyCount) * 100), 18);
                return (
                  <div
                    key={day.date}
                    className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                  >
                    <span className="text-[11px] font-semibold text-purple-700">
                      {day.count > 0 ? day.count : ''}
                    </span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-lg transition-all ${
                        day.count > 0
                          ? 'bg-gradient-to-t from-purple-600 to-fuchsia-400 shadow-sm shadow-purple-400/30'
                          : 'bg-purple-100/70'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.fullDay}: ${day.count} booking(s)`}
                    />
                    <span className="text-xs font-medium text-[#7f7597]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Most Borrowed Equipment */}
          <div className="lab-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#231b36]">
                Most Frequently Borrowed
              </h3>
              <span className="text-xs text-[#7f7597]">Top resources</span>
            </div>

            {mostBorrowed.length === 0 ? (
              <EmptyState message="None — no completed or active borrowings yet" />
            ) : (
              <div className="space-y-3">
                {mostBorrowed.map((item) => {
                  const maxB = mostBorrowed[0]?.count || 1;
                  const widthPct = Math.round((item.count / maxB) * 100);
                  return (
                    <div key={item.resourceId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#231b36] truncate pr-2">
                          {item.name}{' '}
                          <span className="text-[#7f7597] font-normal">
                            ({item.code})
                          </span>
                        </span>
                        <span className="font-bold text-purple-600 shrink-0">
                          {item.count}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-purple-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-purple-500 to-violet-500"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category Breakdown */}
          <div className="lab-card p-6">
            <h3 className="text-sm font-bold text-[#231b36] mb-4">
              Category Distribution
            </h3>
            {categoryStats.length === 0 ? (
              <EmptyState message="None — add resources to see category breakdown" />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {categoryStats.map((cat) => (
                  <div
                    key={cat.category}
                    className="p-3 rounded-xl bg-[#faf7ff] border border-purple-100/80"
                  >
                    <p className="text-xs font-bold text-[#231b36] truncate">
                      {cat.category}
                    </p>
                    <p className="text-[11px] text-[#7f7597] mt-1">
                      {cat.available} avail · {cat.inUse} in use ·{' '}
                      {cat.maintenance} maint
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity Log */}
          <div className="lab-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#231b36]">
                Recent Lab Activity
              </h3>
              <Wrench className="w-4 h-4 text-purple-400" />
            </div>
            {logs.length === 0 ? (
              <EmptyState message="None — activity logs will appear here" />
            ) : (
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {logs.map((log) => (
                  <div
                    key={log._id}
                    className="text-xs flex items-start justify-between gap-2 pb-2 border-b border-purple-50 last:border-none"
                  >
                    <div>
                      <p className="font-semibold text-[#231b36]">
                        {log.details || log.action}
                      </p>
                      <p className="text-[11px] text-[#7f7597]">
                        by {log.user?.name || 'System'}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#7f7597] shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
