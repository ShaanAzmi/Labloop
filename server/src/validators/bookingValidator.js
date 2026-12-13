import { body } from 'express-validator';

export const createBookingValidator = [
  body('resourceId')
    .notEmpty()
    .withMessage('Resource is required.')
    .isMongoId()
    .withMessage('Invalid resource ID.'),
  body('startTime')
    .notEmpty()
    .withMessage('Start time is required.')
    .isISO8601()
    .withMessage('Start time must be a valid ISO date.'),
  body('endTime')
    .notEmpty()
    .withMessage('End time is required.')
    .isISO8601()
    .withMessage('End time must be a valid ISO date.'),
  body('purpose')
    .trim()
    .isLength({ min: 3, max: 300 })
    .withMessage('Purpose must be between 3 and 300 characters.'),
];

export const updateBookingStatusValidator = [
  body('status')
    .isIn(['approved', 'rejected', 'active', 'returned', 'cancelled'])
    .withMessage('Invalid target booking status.'),
  body('reviewNote').optional().trim().isLength({ max: 300 }),
];
