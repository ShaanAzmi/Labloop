import mongoose from 'mongoose';

export const RESOURCE_CATEGORIES = [
  'Laptop & Desktop',
  'Projector',
  'Dev Board',
  'Lab Instrument',
  'Camera & AV',
  'Conference Room',
];

export const RESOURCE_CONDITIONS = ['excellent', 'good', 'fair', 'damaged'];
export const RESOURCE_STATUSES = ['available', 'reserved', 'in_use', 'maintenance', 'archived'];

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Resource name is required'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    code: {
      type: String,
      required: [true, 'Identification code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: RESOURCE_CATEGORIES,
      required: [true, 'Category is required'],
    },
    condition: {
      type: String,
      enum: RESOURCE_CONDITIONS,
      default: 'excellent',
    },
    status: {
      type: String,
      enum: RESOURCE_STATUSES,
      default: 'available',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    specs: {
      type: String,
      trim: true,
      default: '',
    },
    totalBookings: {
      type: Number,
      default: 0,
      min: 0,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

resourceSchema.index({ status: 1, category: 1 });
resourceSchema.index({ isArchived: 1 });

export default mongoose.model('Resource', resourceSchema);
