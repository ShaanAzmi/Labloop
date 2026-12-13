import Resource from '../models/Resource.js';
import Booking from '../models/Booking.js';
import Maintenance from '../models/Maintenance.js';
import ActivityLog from '../models/ActivityLog.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../utils/activityLogger.js';

export const getResources = asyncHandler(async (req, res) => {
  const { search, category, status, includeArchived } = req.query;

  const filter = {};
  if (includeArchived !== 'true') {
    filter.isArchived = false;
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (status && status !== 'all') {
    filter.status = status;
  }
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { location: { $regex: search, $options: 'i' } },
    ];
  }

  const resources = await Resource.find(filter).sort({ createdAt: -1 });
  res.json({
    success: true,
    count: resources.length,
    resources,
  });
});

export const getResourceById = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    throw new ApiError(404, 'Resource not found.');
  }

  const [bookings, maintenanceTickets, history] = await Promise.all([
    Booking.find({ resource: resource._id })
      .populate('user', 'name email role')
      .sort({ startTime: -1 })
      .limit(15),
    Maintenance.find({ resource: resource._id })
      .populate('reportedBy', 'name role')
      .populate('assignedTo', 'name role')
      .sort({ createdAt: -1 })
      .limit(10),
    ActivityLog.find({ entityId: resource._id })
      .populate('user', 'name role')
      .sort({ timestamp: -1 })
      .limit(15),
  ]);

  res.json({
    success: true,
    resource,
    bookings,
    maintenanceTickets,
    history,
  });
});

export const createResource = asyncHandler(async (req, res) => {
  const { name, code, category, condition, status, location, description, specs } =
    req.body;

  const normalizedCode = code.toUpperCase().trim();
  const duplicate = await Resource.findOne({ code: normalizedCode });
  if (duplicate) {
    throw new ApiError(409, `Resource code '${normalizedCode}' already exists.`);
  }

  const resource = await Resource.create({
    name,
    code: normalizedCode,
    category,
    condition: condition || 'excellent',
    status: status || 'available',
    location,
    description: description || '',
    specs: specs || '',
  });

  await logActivity({
    userId: req.user._id,
    action: 'RESOURCE_CREATED',
    entityType: 'Resource',
    entityId: resource._id,
    details: `Added ${resource.name} (${resource.code}) to ${resource.location}`,
  });

  res.status(201).json({
    success: true,
    resource,
  });
});

export const updateResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    throw new ApiError(404, 'Resource not found.');
  }

  const updatableFields = [
    'name',
    'code',
    'category',
    'condition',
    'status',
    'location',
    'description',
    'specs',
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      resource[field] =
        field === 'code' ? String(req.body[field]).toUpperCase().trim() : req.body[field];
    }
  }

  if (resource.status === 'archived') {
    resource.isArchived = true;
  }

  await resource.save();

  await logActivity({
    userId: req.user._id,
    action: 'RESOURCE_UPDATED',
    entityType: 'Resource',
    entityId: resource._id,
    details: `Updated ${resource.name} (${resource.code})`,
  });

  res.json({
    success: true,
    resource,
  });
});

export const archiveResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) {
    throw new ApiError(404, 'Resource not found.');
  }

  const activeBooking = await Booking.exists({
    resource: resource._id,
    status: { $in: ['approved', 'active'] },
  });

  if (activeBooking) {
    throw new ApiError(
      409,
      'Cannot archive a resource with active or approved upcoming bookings.'
    );
  }

  // Archive instead of hard delete to preserve historical booking & maintenance analytics
  resource.isArchived = true;
  resource.status = 'archived';
  await resource.save();

  await logActivity({
    userId: req.user._id,
    action: 'RESOURCE_ARCHIVED',
    entityType: 'Resource',
    entityId: resource._id,
    details: `Archived ${resource.name} (${resource.code})`,
  });

  res.json({
    success: true,
    message: 'Resource archived successfully. Historical records preserved.',
    resource,
  });
});
