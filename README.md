# LabLoop — Shared Resource & Maintenance Management

A centralized MERN stack platform for managing shared college laboratory equipment, time-slot reservations, maintenance tickets, and real-time resource utilization.

## 1. The Problem It Solves

In college laboratories and shared innovation spaces, students and faculty frequently share laptops, projectors, development boards, oscilloscopes, cameras, and conference rooms. Without a central system, teams rely on spreadsheets, WhatsApp messages, or paper registers—leading to double-bookings, unclear equipment availability, untracked check-outs, and unreported hardware damage.

**LabLoop** centralizes the entire lifecycle:
- Real-time equipment availability & condition tracking
- Conflict-free time-slot reservations with staff/admin approval
- Check-out / return state transitions with overdue detection
- Maintenance issue reporting, technician assignment, and resolution history
- Live analytics powered by MongoDB aggregation pipelines

---

## 2. Core Features

1. **Resource Management**
   - Add, edit, and soft-archive resources (preserving historical booking and maintenance records for analytics).
   - Categorize equipment (`Laptop & Desktop`, `Projector`, `Dev Board`, `Lab Instrument`, `Camera & AV`, `Conference Room`).
   - Search by name, identification code, or lab room, and view per-resource booking/maintenance history.
2. **Reservation System (Zero-Conflict Booking)**
   - Users request equipment with specific start/end timestamps and purpose.
   - Backend overlap detection prevents double-bookings at both request and approval stages.
   - Full lifecycle: `pending` → `approved` → `active` (checked out) → `returned` (or `rejected` / `cancelled`).
3. **Maintenance & Issue Tracking**
   - Anyone can report damaged or malfunctioning equipment.
   - High/critical tickets automatically mark the resource as `damaged` and lock it in `maintenance` status so it cannot be reserved.
   - Staff/Admin can assign technicians and record resolution notes, automatically restoring the resource to `available`.
4. **Analytics Dashboard**
   - Real-time KPIs: active check-outs, available resources, utilization percentage, pending approvals, and overdue returns.
   - MongoDB aggregation pipelines for 7-day reservation activity, most frequently borrowed equipment, and category distribution.

---

## 3. Technologies Used

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Vite, React Router, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, Express Validator, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, Morgan
- **Database:** MongoDB & Mongoose ODM (with automatic `mongodb-memory-server` fallback if no local MongoDB daemon is running)
- **Testing:** Node.js built-in test runner (`node --test`)

---

## 4. Application Architecture

```text
Frigga/
├── client/                     # React + TypeScript + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/         # Reusable UI (Modal, StatusBadge, EmptyState)
│   │   ├── context/            # AuthContext (JWT session & role helpers)
│   │   ├── layouts/            # AppLayout (navigation shell)
│   │   ├── pages/              # LandingAuth, Dashboard, Resources, Bookings, Maintenance
│   │   ├── services/           # Axios API client with auth interceptor
│   │   └── types/              # Shared TypeScript interfaces
│   └── package.json
├── server/                     # Node.js + Express.js + Mongoose backend
│   ├── src/
│   │   ├── config/             # MongoDB connection + in-memory fallback
│   │   ├── controllers/        # Route handlers (auth, resources, bookings, maintenance, analytics)
│   │   ├── middleware/         # JWT protect, RBAC authorize, express-validator, errorHandler
│   │   ├── models/             # User, Resource, Booking, Maintenance, ActivityLog
│   │   ├── routes/             # REST API route definitions
│   │   ├── services/           # bookingService (conflict & state machine), analyticsService (aggregations)
│   │   ├── utils/              # ApiError, asyncHandler, activityLogger, seedData
│   │   └── validators/         # Input validation schemas
│   ├── tests/                  # Integration tests (node --test)
│   └── package.json
└── README.md
```

### Key MongoDB Collections
- **Users:** `name`, `email`, `password` (hashed), `role` (`student`, `faculty`, `staff`, `admin`), `department`
- **Resources:** `name`, `code`, `category`, `condition`, `status`, `location`, `specs`, `totalBookings`, `isArchived`
- **Bookings:** `user`, `resource`, `startTime`, `endTime`, `purpose`, `status`, `reviewedBy`, `checkedOutAt`, `returnedAt`
- **Maintenance:** `resource`, `reportedBy`, `assignedTo`, `title`, `description`, `priority`, `status`, `resolutionNotes`
- **ActivityLogs:** `user`, `action`, `entityType`, `entityId`, `details`, `timestamp`

### Core REST API Endpoints
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/staff`
- `GET /api/resources`, `GET /api/resources/:id`, `POST /api/resources`, `PATCH /api/resources/:id`, `DELETE /api/resources/:id` (soft-archive)
- `GET /api/bookings`, `GET /api/bookings/check-availability`, `POST /api/bookings`, `PATCH /api/bookings/:id/status`
- `GET /api/maintenance`, `POST /api/maintenance`, `PATCH /api/maintenance/:id`
- `GET /api/analytics`, `GET /api/analytics/activity`

---

## 5. Setup & Installation

### Prerequisites
- Node.js v18+ (tested on v22.14.0)
- npm v9+
- Optional: Local MongoDB (`mongodb://127.0.0.1:27017/labloop`) or MongoDB Atlas URI. If no MongoDB daemon is running, the server automatically starts an in-memory MongoDB instance and seeds sample data.

### Install Dependencies

```bash
# 1. Install backend dependencies
cd server
npm install

# 2. Configure environment (optional — defaults work out-of-the-box)
cp .env.example .env

# 3. Install frontend dependencies
cd ../client
npm install
```

---

## 6. Running the Application

Open two terminals:

**Terminal 1 — Start Backend (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 — Start Frontend (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

### Demo Accounts (Pre-seeded)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@labloop.edu` | `password123` |
| **Lab Staff** | `staff@labloop.edu` | `password123` |
| **Student** | `student@labloop.edu` | `password123` |
| **Faculty** | `faculty@labloop.edu` | `password123` |

---

## 7. Testing & Known Limitations

Run backend integration tests:
```bash
cd server
npm test
```

Build and type-check the frontend:
```bash
cd client
npm run build
```

**Known Limitations:**
- When running in automatic `mongodb-memory-server` fallback mode (without an external `MONGODB_URI`), data resets when the backend process restarts. Connect a persistent MongoDB / Atlas URI in `server/.env` for durable storage.
- Concurrent booking requests rely on application-level overlap checks at request and approval time; under extreme multi-node write contention, MongoDB replica-set transactions would be needed for strict serializability.

---

## 8. AI Development Experience (Code0)

During development, **Code0** (`frigga.code0` VS Code extension) was used to accelerate backend architecture, business logic, and verification:

1. **Booking Overlap Detection & State Machine (`server/src/services/bookingService.js`)**
   - **How Code0 helped:** Generated the initial interval-overlap query (`startTime < requestedEnd && endTime > requestedStart`) and status transition map (`pending` → `approved` → `active` → `returned`).
   - **Independently verified:** Tested edge cases manually and via `server/tests/api.test.js`, ensuring back-to-back bookings (e.g., `10:00–12:00` and `12:00–14:00`) are allowed while overlapping ones (`11:00–13:00`) return `409 Conflict`, and verified that `syncResourceStatus` respects open maintenance tickets before marking a resource `available`.
   - **Outcome:** Reliable double-booking prevention at both request and approval stages.

2. **MongoDB Aggregation Pipelines (`server/src/services/analyticsService.js`)**
   - **How Code0 helped:** Drafted `$group`, `$lookup`, and `$dateToString` aggregation stages for top borrowed equipment, category breakdowns, and 7-day booking counts.
   - **Independently verified:** Inspected the pipeline outputs against seeded data and added zero-fill logic for days with 0 bookings so the 7-day chart renders consistently.
   - **Outcome:** Real-time dashboard analytics computed directly in MongoDB.

3. **Role-Based Access Control & Validation Middleware (`server/src/middleware/auth.js`, `server/src/middleware/errorHandler.js`)**
   - **How Code0 helped:** Scaffolded JWT verification (`protect`), role-checking (`authorize`), and centralized Mongoose error mapping (`CastError`, `ValidationError`, duplicate key `11000`).
   - **Independently verified:** Tested unauthorized student mutations (`POST /api/resources`) and invalid MongoDB ObjectIds to confirm clean `403` and `400` JSON responses.
   - **Outcome:** Consistent, secure API error handling across all routes.

4. **Backend Integration Test Suite (`server/tests/api.test.js`)**
   - **How Code0 helped:** Structured end-to-end HTTP test cases using Node's native `node:test` runner and `mongodb-memory-server`.
   - **Independently verified:** Ran `npm test` and verified all 5 integration test suites pass without external database dependencies.
   - **Outcome:** Automated regression coverage for auth, RBAC, booking conflicts, maintenance locking, and analytics.
