import ActivityLog from '../models/ActivityLog.js';

/**
 * Records an audit trail entry for resource, booking, or maintenance events.
 */
export async function logActivity({ userId, action, entityType, entityId, details = '' }) {
  try {
    await ActivityLog.create({
      user: userId,
      action,
      entityType,
      entityId,
      details,
    });
  } catch (err) {
    console.error('ActivityLog write failed:', err.message);
  }
}
