import User from '../models/User.js';
import Resource from '../models/Resource.js';
import Booking from '../models/Booking.js';
import Maintenance from '../models/Maintenance.js';
import ActivityLog from '../models/ActivityLog.js';

export async function seedDatabaseIfEmpty({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return false;
  }

  if (force) {
    await Promise.all([
      ActivityLog.deleteMany({}),
      Maintenance.deleteMany({}),
      Booking.deleteMany({}),
      Resource.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const users = await User.create([
    {
      name: 'Dr. Meera Nair',
      email: 'admin@labloop.edu',
      password: 'password123',
      role: 'admin',
      department: 'Central Instrumentation Facility',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'staff@labloop.edu',
      password: 'password123',
      role: 'staff',
      department: 'Electronics & IoT Lab',
    },
    {
      name: 'Ananya Sharma',
      email: 'student@labloop.edu',
      password: 'password123',
      role: 'student',
      department: 'Computer Science & Engineering',
    },
    {
      name: 'Prof. Vikram Rao',
      email: 'faculty@labloop.edu',
      password: 'password123',
      role: 'faculty',
      department: 'Robotics & AI',
    },
  ]);

  const [admin, staff, student, faculty] = users;

  const resources = await Resource.create([
    {
      name: 'Epson EB-X49 3LCD Projector',
      code: 'LAB-PROJ-01',
      category: 'Projector',
      condition: 'excellent',
      status: 'available',
      location: 'Seminar Hall B - Room 102',
      description: '3600 Lumens XGA conference and lecture projector with HDMI.',
      specs: '3600 lm · XGA · HDMI/VGA',
      totalBookings: 14,
    },
    {
      name: 'MacBook Pro 16" M3 Lab Unit',
      code: 'LAB-LAP-04',
      category: 'Laptop & Desktop',
      condition: 'excellent',
      status: 'in_use',
      location: 'AI & Vision Lab - Rack A',
      description: 'High-memory workstation laptop for ML model prototyping.',
      specs: 'M3 Pro · 36GB RAM · 1TB SSD',
      totalBookings: 22,
    },
    {
      name: 'NVIDIA Jetson Orin Nano Kit',
      code: 'LAB-DEV-09',
      category: 'Dev Board',
      condition: 'good',
      status: 'reserved',
      location: 'IoT & Embedded Lab - Bench 3',
      description: 'Edge AI developer kit with camera module and cooling fan.',
      specs: '40 TOPS · 8GB LPDDR5 · NVMe',
      totalBookings: 19,
    },
    {
      name: 'Tektronix TBS1052C Oscilloscope',
      code: 'LAB-INST-02',
      category: 'Lab Instrument',
      condition: 'damaged',
      status: 'maintenance',
      location: 'Electronics Lab - Station 5',
      description: '50 MHz 2-channel digital storage oscilloscope.',
      specs: '50 MHz · 1 GS/s · 2 Channels',
      totalBookings: 11,
    },
    {
      name: 'Sony Alpha a6400 4K Camera Kit',
      code: 'LAB-CAM-03',
      category: 'Camera & AV',
      condition: 'excellent',
      status: 'available',
      location: 'Media & HCI Studio - Room 305',
      description: 'Mirrorless camera with 16-50mm lens, tripod, and lapel mic.',
      specs: '24.2MP · 4K30 · E-Mount',
      totalBookings: 9,
    },
    {
      name: 'Innovation Pod Conference Room',
      code: 'LAB-ROOM-01',
      category: 'Conference Room',
      condition: 'excellent',
      status: 'available',
      location: 'Academic Block C - Floor 2',
      description: '8-seater soundproof collaboration room with 65" smart display.',
      specs: '8 Seats · 65" 4K Display · Whiteboard',
      totalBookings: 27,
    },
  ]);

  const now = new Date();
  const hoursFromNow = (h) => new Date(now.getTime() + h * 60 * 60 * 1000);
  const daysAgo = (d, durationH = 2) => {
    const start = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + durationH * 60 * 60 * 1000);
    return { start, end };
  };

  const bookings = await Booking.create([
    {
      user: student._id,
      resource: resources[1]._id,
      startTime: hoursFromNow(-2),
      endTime: hoursFromNow(3),
      purpose: 'Computer Vision capstone inference benchmarking',
      status: 'active',
      reviewedBy: admin._id,
      checkedOutAt: hoursFromNow(-2),
    },
    {
      user: faculty._id,
      resource: resources[2]._id,
      startTime: hoursFromNow(4),
      endTime: hoursFromNow(7),
      purpose: 'Autonomous drone obstacle detection demo',
      status: 'approved',
      reviewedBy: staff._id,
    },
    {
      user: student._id,
      resource: resources[0]._id,
      startTime: hoursFromNow(24),
      endTime: hoursFromNow(26),
      purpose: 'IEEE Student Chapter technical workshop presentation',
      status: 'pending',
    },
    {
      user: faculty._id,
      resource: resources[5]._id,
      startTime: hoursFromNow(28),
      endTime: hoursFromNow(30),
      purpose: 'Thesis defense committee review meeting',
      status: 'pending',
    },
    {
      user: student._id,
      resource: resources[4]._id,
      startTime: daysAgo(2).start,
      endTime: daysAgo(2).end,
      purpose: 'HCI user study usability recording',
      status: 'returned',
      reviewedBy: staff._id,
      checkedOutAt: daysAgo(2).start,
      returnedAt: daysAgo(2).end,
      createdAt: daysAgo(3).start,
    },
    {
      user: faculty._id,
      resource: resources[5]._id,
      startTime: daysAgo(1).start,
      endTime: daysAgo(1).end,
      purpose: 'Department curriculum planning sync',
      status: 'returned',
      reviewedBy: admin._id,
      checkedOutAt: daysAgo(1).start,
      returnedAt: daysAgo(1).end,
      createdAt: daysAgo(1).start,
    },
  ]);

  const tickets = await Maintenance.create([
    {
      resource: resources[3]._id,
      reportedBy: student._id,
      assignedTo: staff._id,
      title: 'Channel 2 BNC connector loose & noisy baseline',
      description:
        'Signal fluctuates intermittently when probing 5V square wave on Channel 2.',
      priority: 'high',
      status: 'in_progress',
    },
    {
      resource: resources[0]._id,
      reportedBy: faculty._id,
      assignedTo: staff._id,
      title: 'Lamp filter cleaning reminder',
      description: 'Projector displayed filter warning after 400 hours of use.',
      priority: 'low',
      status: 'resolved',
      resolutionNotes: 'Cleaned air filter and reset lamp timer.',
      resolvedAt: daysAgo(1).start,
    },
  ]);

  await ActivityLog.create([
    {
      user: student._id,
      action: 'BOOKING_REQUESTED',
      entityType: 'Booking',
      entityId: bookings[2]._id,
      details: 'Requested Epson EB-X49 3LCD Projector (LAB-PROJ-01)',
    },
    {
      user: staff._id,
      action: 'MAINTENANCE_UPDATED',
      entityType: 'Maintenance',
      entityId: tickets[0]._id,
      details: 'Assigned Tektronix TBS1052C Oscilloscope repair to Rohan Kulkarni',
    },
    {
      user: admin._id,
      action: 'BOOKING_ACTIVE',
      entityType: 'Booking',
      entityId: bookings[0]._id,
      details: 'Checked out MacBook Pro 16" M3 Lab Unit to Ananya Sharma',
    },
  ]);

  return true;
}
