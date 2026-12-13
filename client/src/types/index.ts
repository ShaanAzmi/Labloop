export type UserRole = 'student' | 'faculty' | 'staff' | 'admin';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  createdAt?: string;
}

export type ResourceCategory =
  | 'Laptop & Desktop'
  | 'Projector'
  | 'Dev Board'
  | 'Lab Instrument'
  | 'Camera & AV'
  | 'Conference Room';

export type ResourceCondition = 'excellent' | 'good' | 'fair' | 'damaged';
export type ResourceStatus =
  | 'available'
  | 'reserved'
  | 'in_use'
  | 'maintenance'
  | 'archived';

export interface Resource {
  _id: string;
  name: string;
  code: string;
  category: ResourceCategory;
  condition: ResourceCondition;
  status: ResourceStatus;
  location: string;
  description: string;
  specs: string;
  totalBookings: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type BookingStatus =
  | 'pending'
  | 'approved'
  | 'active'
  | 'returned'
  | 'rejected'
  | 'cancelled';

export interface Booking {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
    role: UserRole;
    department?: string;
  };
  resource: {
    _id: string;
    name: string;
    code: string;
    category: ResourceCategory;
    location: string;
    status: ResourceStatus;
  };
  startTime: string;
  endTime: string;
  purpose: string;
  status: BookingStatus;
  reviewedBy?: { _id: string; name: string; role: UserRole } | null;
  reviewNote?: string;
  checkedOutAt?: string | null;
  returnedAt?: string | null;
  createdAt: string;
}

export type MaintenancePriority = 'low' | 'medium' | 'high' | 'critical';
export type MaintenanceStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface MaintenanceTicket {
  _id: string;
  resource: {
    _id: string;
    name: string;
    code: string;
    category: ResourceCategory;
    location: string;
    status: ResourceStatus;
    condition: ResourceCondition;
  };
  reportedBy: { _id: string; name: string; email: string; role: UserRole };
  assignedTo?: { _id: string; name: string; email: string; role: UserRole } | null;
  title: string;
  description: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  resolutionNotes: string;
  resolvedAt?: string | null;
  createdAt: string;
}

export interface AnalyticsData {
  summary: {
    totalResources: number;
    availableResources: number;
    inUseResources: number;
    maintenanceResources: number;
    pendingBookings: number;
    activeBookings: number;
    overdueReturns: number;
    openMaintenance: number;
    utilizationRate: number;
  };
  mostBorrowed: Array<{
    resourceId: string;
    name: string;
    code: string;
    category: string;
    status: string;
    count: number;
  }>;
  categoryStats: Array<{
    category: string;
    total: number;
    available: number;
    inUse: number;
    maintenance: number;
  }>;
  last7Days: Array<{
    date: string;
    label: string;
    fullDay: string;
    count: number;
  }>;
  maintenanceByStatus: Array<{
    status: string;
    count: number;
  }>;
}

export interface ActivityLog {
  _id: string;
  user: { _id: string; name: string; role: UserRole };
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  timestamp: string;
}
