import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../utils/activityLogger.js';

const JWT_SECRET = process.env.JWT_SECRET || 'labloop-dev-secret-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function signToken(userId) {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, department } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Public registration defaults to student or faculty; admin/staff accounts are seeded or created by admins
  const safeRole = role === 'faculty' ? 'faculty' : 'student';

  const user = await User.create({
    name,
    email,
    password,
    role: safeRole,
    department: department || 'Computer Science & Engineering',
  });

  await logActivity({
    userId: user._id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    details: `${user.name} registered as ${user.role}`,
  });

  const token = signToken(user._id);
  res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user._id);
  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

export const listStaffUsers = asyncHandler(async (_req, res) => {
  const staff = await User.find({ role: { $in: ['admin', 'staff'] } })
    .select('name email role department')
    .sort({ name: 1 });

  res.json({
    success: true,
    users: staff.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department,
    })),
  });
});
