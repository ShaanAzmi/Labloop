import Resource from '../models/Resource.js';
import Booking from '../models/Booking.js';
import Maintenance from '../models/Maintenance.js';

/**
 * Computes real-time lab analytics using MongoDB aggregation pipelines.
 */
export async function getDashboardAnalytics() {
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalResources,
    availableResources,
    inUseResources,
    maintenanceResources,
    pendingBookings,
    activeBookings,
    overdueReturns,
    openMaintenance,
    mostBorrowed,
    categoryStats,
    dailyBookingsRaw,
    maintenanceByStatus,
  ] = await Promise.all([
    Resource.countDocuments({ isArchived: false }),
    Resource.countDocuments({ isArchived: false, status: 'available' }),
    Resource.countDocuments({ isArchived: false, status: { $in: ['in_use', 'reserved'] } }),
    Resource.countDocuments({ isArchived: false, status: 'maintenance' }),
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'active' }),
    Booking.countDocuments({ status: 'active', endTime: { $lt: now } }),
    Maintenance.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
    Booking.aggregate([
      { $match: { status: { $in: ['approved', 'active', 'returned'] } } },
      { $group: { _id: '$resource', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'resources',
          localField: '_id',
          foreignField: '_id',
          as: 'resource',
        },
      },
      { $unwind: '$resource' },
      {
        $project: {
          _id: 0,
          resourceId: '$_id',
          name: '$resource.name',
          code: '$resource.code',
          category: '$resource.category',
          status: '$resource.status',
          count: 1,
        },
      },
    ]),
    Resource.aggregate([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
          available: {
            $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] },
          },
          inUse: {
            $sum: { $cond: [{ $in: ['$status', ['in_use', 'reserved']] }, 1, 0] },
          },
          maintenance: {
            $sum: { $cond: [{ $eq: ['$status', 'maintenance'] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1 } },
      {
        $project: {
          _id: 0,
          category: '$_id',
          total: 1,
          available: 1,
          inUse: 1,
          maintenance: 1,
        },
      },
    ]),
    Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          status: { $ne: 'rejected' },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Maintenance.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          status: '$_id',
          count: 1,
        },
      },
    ]),
  ]);

  // Fill in all 7 days for the chart so zero-booking days still render cleanly
  const dailyMap = new Map(dailyBookingsRaw.map((d) => [d._id, d.count]));
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1);
    last7Days.push({
      date: iso,
      label,
      fullDay: d.toLocaleDateString('en-US', { weekday: 'short' }),
      count: dailyMap.get(iso) || 0,
    });
  }

  const utilizationRate =
    totalResources > 0
      ? Math.round((inUseResources / totalResources) * 100)
      : 0;

  return {
    summary: {
      totalResources,
      availableResources,
      inUseResources,
      maintenanceResources,
      pendingBookings,
      activeBookings,
      overdueReturns,
      openMaintenance,
      utilizationRate,
    },
    mostBorrowed,
    categoryStats,
    last7Days,
    maintenanceByStatus,
  };
}
