import ActivityLog from '../models/ActivityLog.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getDashboardAnalytics } from '../services/analyticsService.js';

export const getAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await getDashboardAnalytics();
  res.json({
    success: true,
    analytics,
  });
});

export const getActivityLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const logs = await ActivityLog.find()
    .populate('user', 'name role')
    .sort({ timestamp: -1 })
    .limit(limit);

  res.json({
    success: true,
    logs,
  });
});
