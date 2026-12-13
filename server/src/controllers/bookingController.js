import Booking from '../models/Booking.js';
import Resource from '../models/Resource.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../utils/activityLogger.js';
import {
  findConflictingBooking,
  transitionBookingStatus,
  validateBookingWindow,
} from '../services/bookingService.js';

export const getBookings = asyncHandler(async (req, res) => {
  const { status, resourceId, mine } = req.query;
  const filter = {};

  const isPrivileged = ['admin', 'staff'].includes(req.user.role);
  if (!isPrivileged || mine === 'true') {
    filter.user = req.user._id;
  }

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (resourceId) {
    filter.resource = resourceId;
  }

  const bookings = await Booking.find(filter)
    .populate('user', 'name email role department')
    .populate('resource', 'name code category location status')
    .populate('reviewedBy', 'name role')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: bookings.length,
    bookings,
  });
});

export const checkAvailability = asyncHandler(async (req, res) => {
  const { resourceId, startTime, endTime } = req.query;
  if (!resourceId || !startTime || !endTime) {
    throw new ApiError(400, 'resourceId, startTime, and endTime are required.');
  }

  const { start, end } = validateBookingWindow(startTime, endTime);
  const conflict = await findConflictingBooking({
    resourceId,
    startTime: start,
    endTime: end,
  });

  res.json({
    success: true,
    available: !conflict,
    conflict: conflict
      ? {
          id: conflict._id,
          startTime: conflict.startTime,
          endTime: conflict.endTime,
          status: conflict.status,
          bookedBy: conflict.user?.name || 'Another user',
        }
      : null,
  });
});

export const createBooking = asyncHandler(async (req, res) => {
  const { resourceId, startTime, endTime, purpose } = req.body;

  const resource = await Resource.findById(resourceId);
  if (!resource || resource.isArchived) {
    throw new ApiError(404, 'Resource not found or has been archived.');
  }

  if (resource.status === 'maintenance') {
    throw new ApiError(
      409,
      `Resource '${resource.name}' is currently under maintenance and cannot be reserved.`
    );
  }

  const { start, end } = validateBookingWindow(startTime, endTime);

  const conflict = await findConflictingBooking({
    resourceId,
    startTime: start,
    endTime: end,
  });

  if (conflict) {
    throw new ApiError(
      409,
      `Time slot conflicts with an existing ${conflict.status} reservation (${new Date(
        conflict.startTime
      ).toLocaleString()} - ${new Date(conflict.endTime).toLocaleString()}).`
    );
  }

  const booking = await Booking.create({
    user: req.user._id,
    resource: resourceId,
    startTime: start,
    endTime: end,
    purpose,
    status: 'pending',
  });

  await logActivity({
    userId: req.user._id,
    action: 'BOOKING_REQUESTED',
    entityType: 'Booking',
    entityId: booking._id,
    details: `Requested ${resource.name} (${resource.code})`,
  });

  const populated = await Booking.findById(booking._id)
    .populate('user', 'name email role department')
    .populate('resource', 'name code category location status');

  res.status(201).json({
    success: true,
    booking: populated,
  });
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, reviewNote } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const isPrivileged = ['admin', 'staff'].includes(req.user.role);
  const isOwner = booking.user.toString() === req.user._id.toString();

  if (status === 'cancelled') {
    if (!isOwner && !isPrivileged) {
      throw new ApiError(403, 'You can only cancel your own reservations.');
    }
  } else if (!isPrivileged) {
    throw new ApiError(
      403,
      'Only lab staff or administrators can approve, reject, check out, or return reservations.'
    );
  }

  const updated = await transitionBookingStatus({
    booking,
    nextStatus: status,
    actor: req.user,
    reviewNote,
  });

  await logActivity({
    userId: req.user._id,
    action: `BOOKING_${status.toUpperCase()}`,
    entityType: 'Booking',
    entityId: updated._id,
    details: reviewNote || `Booking marked as ${status}`,
  });

  const populated = await Booking.findById(updated._id)
    .populate('user', 'name email role department')
    .populate('resource', 'name code category location status')
    .populate('reviewedBy', 'name role');

  res.json({
    success: true,
    booking: populated,
  });
});
