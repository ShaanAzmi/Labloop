import mongoose from 'mongoose';

export const MAINTENANCE_PRIORITIES = ['low', 'medium', 'high', 'critical'];
export const MAINTENANCE_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

const maintenanceSchema = new mongoose.Schema(
  {
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: [true, 'Resource is required'],
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required'],
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    priority: {
      type: String,
      enum: MAINTENANCE_PRIORITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: MAINTENANCE_STATUSES,
      default: 'open',
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

maintenanceSchema.index({ resource: 1, status: 1 });
maintenanceSchema.index({ status: 1, priority: 1 });

export default mongoose.model('Maintenance', maintenanceSchema);
