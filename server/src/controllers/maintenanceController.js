import Maintenance from '../models/Maintenance.js';
import Resource from '../models/Resource.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../utils/activityLogger.js';
import { syncResourceStatus } from '../services/bookingService.js';

export const getMaintenanceTickets = asyncHandler(async (req, res) => {
  const { status, priority, resourceId } = req.query;
  const filter = {};

  if (status && status !== 'all') filter.status = status;
  if (priority && priority !== 'all') filter.priority = priority;
  if (resourceId) filter.resource = resourceId;

  const tickets = await Maintenance.find(filter)
    .populate('resource', 'name code category location status condition')
    .populate('reportedBy', 'name email role')
    .populate('assignedTo', 'name email role')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: tickets.length,
    tickets,
  });
});

export const createMaintenanceTicket = asyncHandler(async (req, res) => {
  const { resourceId, title, description, priority } = req.body;

  const resource = await Resource.findById(resourceId);
  if (!resource || resource.isArchived) {
    throw new ApiError(404, 'Resource not found or archived.');
  }

  const ticket = await Maintenance.create({
    resource: resourceId,
    reportedBy: req.user._id,
    title,
    description,
    priority: priority || 'medium',
  });

  // Transition resource into maintenance state and update condition if severe
  resource.status = 'maintenance';
  if (priority === 'high' || priority === 'critical') {
    resource.condition = 'damaged';
  }
  await resource.save();

  await logActivity({
    userId: req.user._id,
    action: 'MAINTENANCE_REPORTED',
    entityType: 'Maintenance',
    entityId: ticket._id,
    details: `Reported "${title}" on ${resource.name} (${resource.code})`,
  });

  const populated = await Maintenance.findById(ticket._id)
    .populate('resource', 'name code category location status condition')
    .populate('reportedBy', 'name email role')
    .populate('assignedTo', 'name email role');

  res.status(201).json({
    success: true,
    ticket: populated,
  });
});

export const updateMaintenanceTicket = asyncHandler(async (req, res) => {
  const ticket = await Maintenance.findById(req.params.id);
  if (!ticket) {
    throw new ApiError(404, 'Maintenance ticket not found.');
  }

  const { status, priority, assignedTo, resolutionNotes } = req.body;

  if (priority !== undefined) ticket.priority = priority;
  if (assignedTo !== undefined) ticket.assignedTo = assignedTo || null;
  if (resolutionNotes !== undefined) ticket.resolutionNotes = resolutionNotes;

  if (status !== undefined) {
    ticket.status = status;
    if (status === 'resolved' || status === 'closed') {
      ticket.resolvedAt = new Date();
    } else {
      ticket.resolvedAt = null;
    }
  }

  await ticket.save();

  // If resolved/closed, restore resource condition to good (if damaged) and sync status
  if (status === 'resolved' || status === 'closed') {
    const resource = await Resource.findById(ticket.resource);
    if (resource && resource.condition === 'damaged') {
      resource.condition = 'good';
      await resource.save();
    }
  }
  await syncResourceStatus(ticket.resource);

  await logActivity({
    userId: req.user._id,
    action: 'MAINTENANCE_UPDATED',
    entityType: 'Maintenance',
    entityId: ticket._id,
    details: `Ticket status: ${ticket.status}${resolutionNotes ? ` — ${resolutionNotes}` : ''}`,
  });

  const populated = await Maintenance.findById(ticket._id)
    .populate('resource', 'name code category location status condition')
    .populate('reportedBy', 'name email role')
    .populate('assignedTo', 'name email role');

  res.json({
    success: true,
    ticket: populated,
  });
});
