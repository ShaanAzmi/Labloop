import { body } from 'express-validator';
import {
  MAINTENANCE_PRIORITIES,
  MAINTENANCE_STATUSES,
} from '../models/Maintenance.js';

export const createMaintenanceValidator = [
  body('resourceId')
    .notEmpty()
    .withMessage('Resource is required.')
    .isMongoId()
    .withMessage('Invalid resource ID.'),
  body('title')
    .trim()
    .isLength({ min: 3, max: 140 })
    .withMessage('Issue title must be between 3 and 140 characters.'),
  body('description')
    .trim()
    .isLength({ min: 5, max: 1000 })
    .withMessage('Description must be between 5 and 1000 characters.'),
  body('priority')
    .optional()
    .isIn(MAINTENANCE_PRIORITIES)
    .withMessage(`Priority must be one of: ${MAINTENANCE_PRIORITIES.join(', ')}.`),
];

export const updateMaintenanceValidator = [
  body('status').optional().isIn(MAINTENANCE_STATUSES),
  body('priority').optional().isIn(MAINTENANCE_PRIORITIES),
  body('assignedTo').optional({ nullable: true }).isMongoId(),
  body('resolutionNotes').optional().trim().isLength({ max: 1000 }),
];
