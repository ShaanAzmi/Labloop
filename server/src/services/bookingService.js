import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';
import Maintenance from '../models/Maintenance.js';
import { ApiError } from '../utils/ApiError.js';

const VALID_TRANSITIONS = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['active', 'cancelled', 'rejected'],
  active: ['returned'],
  returned: [],
  rejected: [],
  cancelled: [],
};

/**
 * Validates that startTime and endTime form a valid future/current reservation window.
 */
export function validateBookingWindow(startTime, endTime) {
  const start = new Date(startTime);
  const end = new Date(endTime);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError(400, 'Invalid startTime or endTime date format.');
  }

  if (start >= end) {
    throw new ApiError(400, 'End time must be strictly after start time.');
  }

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  if (start < fiveMinutesAgo) {
    throw new ApiError(400, 'Booking start time cannot be in the past.');
  }

  const durationMinutes = (end - start) / (1000 * 60);
  if (durationMinutes < 15) {
    throw new ApiError(400, 'Minimum reservation duration is 15 minutes.');
  }
  if (durationMinutes > 7 * 24 * 60) {
    throw new ApiError(400, 'Maximum reservation duration is 7 days.');
  }

  return { start, end };
}

/**
 * Detects any overlapping approved or active booking for the same resource.
 * Overlap condition: existing.startTime < requestedEnd && existing.endTime > requestedStart
 */
export async function findConflictingBooking({
  resourceId,
  startTime,
  endTime,
  excludeBookingId = null,
}) {
  const query = {
    resource: resourceId,
    status: { $in: ['approved', 'active'] },
    startTime: { $lt: new Date(endTime) },
    endTime: { $gt: new Date(startTime) },
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  return Booking.findOne(query).populate('user', 'name email role');
}

/**
 * Recalculates a resource's operational status based on open maintenance and active/approved bookings.
 */
export async function syncResourceStatus(resourceId) {
  const resource = await Resource.findById(resourceId);
  if (!resource || resource.isArchived) return resource;

  const openMaintenance = await Maintenance.exists({
    resource: resourceId,
    status: { $in: ['open', 'in_progress'] },
  });

  if (openMaintenance) {
    resource.status = 'maintenance';
    await resource.save();
    return resource;
  }

  const activeBooking = await Booking.exists({
    resource: resourceId,
    status: 'active',
  });
  if (activeBooking) {
    resource.status = 'in_use';
    await resource.save();
    return resource;
  }

  const upcomingApproved = await Booking.exists({
    resource: resourceId,
    status: 'approved',
    endTime: { $gte: new Date() },
  });
  resource.status = upcomingApproved ? 'reserved' : 'available';
  await resource.save();
  return resource;
}

/**
 * Validates and executes a booking status transition, including conflict re-verification on approval.
 */
export async function transitionBookingStatus({
  booking,
  nextStatus,
  actor,
  reviewNote = '',
}) {
  const allowed = VALID_TRANSITIONS[booking.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot transition booking from '${booking.status}' to '${nextStatus}'.`
    );
  }

  const resource = await Resource.findById(booking.resource);
  if (!resource || resource.isArchived) {
    throw new ApiError(400, 'Associated resource is archived or unavailable.');
  }

  if (nextStatus === 'approved' || nextStatus === 'active') {
    if (resource.status === 'maintenance') {
      throw new ApiError(
        409,
        `Resource '${resource.name}' is currently under maintenance.`
      );
    }

    const conflict = await findConflictingBooking({
      resourceId: booking.resource,
      startTime: booking.startTime,
      endTime: booking.endTime,
      excludeBookingId: booking._id,
    });

    if (conflict) {
      throw new ApiError(
        409,
        `Time slot conflicts with an existing ${conflict.status} booking (${new Date(
          conflict.startTime
        ).toLocaleString()} - ${new Date(conflict.endTime).toLocaleString()}).`
      );
    }
  }

  booking.status = nextStatus;

  if (['approved', 'rejected'].includes(nextStatus)) {
    booking.reviewedBy = actor._id;
    if (reviewNote) booking.reviewNote = reviewNote;
  }

  if (nextStatus === 'active') {
    booking.checkedOutAt = new Date();
    await Resource.findByIdAndUpdate(booking.resource, {
      $inc: { totalBookings: 1 },
    });
  }

  if (nextStatus === 'returned') {
    booking.returnedAt = new Date();
  }

  await booking.save();
  await syncResourceStatus(booking.resource);

  return booking;
}
