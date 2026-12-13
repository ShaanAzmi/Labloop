import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import mongoose from 'mongoose';

process.env.USE_MEMORY_DB = 'true';
process.env.NODE_ENV = 'test';

import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedDatabaseIfEmpty } from '../src/utils/seedData.js';

let server;
let baseUrl;
let adminToken;
let studentToken;
let testResourceId;
let firstBookingId;
let ticketId;

async function request(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  await connectDB();
  await seedDatabaseIfEmpty({ force: true });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
});

test('GET /api/health returns service status', async () => {
  const { status, data } = await request('/api/health');
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.equal(data.service, 'LabLoop API');
});

test('Auth & RBAC: login seeded admin and student, enforce role permissions', async () => {
  const adminRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@labloop.edu', password: 'password123' },
  });
  assert.equal(adminRes.status, 200);
  adminToken = adminRes.data.token;
  assert.equal(adminRes.data.user.role, 'admin');

  const studentRes = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'student@labloop.edu', password: 'password123' },
  });
  assert.equal(studentRes.status, 200);
  studentToken = studentRes.data.token;
  assert.equal(studentRes.data.user.role, 'student');

  // Student should be forbidden from creating a resource
  const forbidden = await request('/api/resources', {
    method: 'POST',
    token: studentToken,
    body: {
      name: 'Unauthorized Drone',
      code: 'LAB-DRONE-99',
      category: 'Dev Board',
      location: 'Room 101',
    },
  });
  assert.equal(forbidden.status, 403);

  // Admin creates a new resource
  const created = await request('/api/resources', {
    method: 'POST',
    token: adminToken,
    body: {
      name: 'Raspberry Pi 5 Lab Kit',
      code: 'LAB-RPI-10',
      category: 'Dev Board',
      location: 'IoT Lab - Bench 1',
      specs: '8GB RAM · Active Cooler',
    },
  });
  assert.equal(created.status, 201);
  testResourceId = created.data.resource._id;
});

test('Booking conflict detection prevents overlapping approved/active slots', async () => {
  const base = Date.now() + 48 * 60 * 60 * 1000;
  const start1 = new Date(base).toISOString();
  const end1 = new Date(base + 2 * 60 * 60 * 1000).toISOString();

  // Student creates booking 1 (T+48h to T+50h)
  const b1 = await request('/api/bookings', {
    method: 'POST',
    token: studentToken,
    body: {
      resourceId: testResourceId,
      startTime: start1,
      endTime: end1,
      purpose: 'Embedded Linux kernel lab',
    },
  });
  assert.equal(b1.status, 201);
  firstBookingId = b1.data.booking._id;

  // Admin approves booking 1
  const approved = await request(`/api/bookings/${firstBookingId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'approved' },
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.booking.status, 'approved');

  // Overlapping booking 2 (T+49h to T+51h) must be rejected with 409
  const start2 = new Date(base + 60 * 60 * 1000).toISOString();
  const end2 = new Date(base + 3 * 60 * 60 * 1000).toISOString();
  const conflictRes = await request('/api/bookings', {
    method: 'POST',
    token: studentToken,
    body: {
      resourceId: testResourceId,
      startTime: start2,
      endTime: end2,
      purpose: 'Overlapping lab session',
    },
  });
  assert.equal(conflictRes.status, 409);

  // Check-out and return transition
  const checkedOut = await request(`/api/bookings/${firstBookingId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'active' },
  });
  assert.equal(checkedOut.status, 200);
  assert.equal(checkedOut.data.booking.status, 'active');

  const returned = await request(`/api/bookings/${firstBookingId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'returned' },
  });
  assert.equal(returned.status, 200);
  assert.equal(returned.data.booking.status, 'returned');
});

test('Maintenance workflow locks resource and restores it on resolution', async () => {
  const report = await request('/api/maintenance', {
    method: 'POST',
    token: studentToken,
    body: {
      resourceId: testResourceId,
      title: 'USB-C power port intermittent',
      description: 'Board reboots when power cable is nudged.',
      priority: 'high',
    },
  });
  assert.equal(report.status, 201);
  ticketId = report.data.ticket._id;
  assert.equal(report.data.ticket.resource.status, 'maintenance');

  // Booking while under maintenance should return 409
  const base = Date.now() + 72 * 60 * 60 * 1000;
  const blocked = await request('/api/bookings', {
    method: 'POST',
    token: studentToken,
    body: {
      resourceId: testResourceId,
      startTime: new Date(base).toISOString(),
      endTime: new Date(base + 60 * 60 * 1000).toISOString(),
      purpose: 'Should be blocked by maintenance',
    },
  });
  assert.equal(blocked.status, 409);

  // Admin resolves maintenance ticket -> resource returns to available
  const resolved = await request(`/api/maintenance/${ticketId}`, {
    method: 'PATCH',
    token: adminToken,
    body: {
      status: 'resolved',
      resolutionNotes: 'Replaced USB-C power adapter and tested under load.',
    },
  });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.data.ticket.status, 'resolved');
  assert.equal(resolved.data.ticket.resource.status, 'available');
});

test('Analytics endpoint returns aggregation summary', async () => {
  const { status, data } = await request('/api/analytics', { token: adminToken });
  assert.equal(status, 200);
  assert.equal(data.success, true);
  assert.ok(data.analytics.summary.totalResources >= 6);
  assert.equal(data.analytics.last7Days.length, 7);
});
