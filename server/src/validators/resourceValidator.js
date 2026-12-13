import { body } from 'express-validator';
import {
  RESOURCE_CATEGORIES,
  RESOURCE_CONDITIONS,
  RESOURCE_STATUSES,
} from '../models/Resource.js';

export const createResourceValidator = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Resource name must be between 2 and 120 characters.'),
  body('code')
    .trim()
    .isLength({ min: 2, max: 32 })
    .withMessage('Identification code must be between 2 and 32 characters.'),
  body('category')
    .isIn(RESOURCE_CATEGORIES)
    .withMessage(`Category must be one of: ${RESOURCE_CATEGORIES.join(', ')}.`),
  body('condition')
    .optional()
    .isIn(RESOURCE_CONDITIONS)
    .withMessage(`Condition must be one of: ${RESOURCE_CONDITIONS.join(', ')}.`),
  body('status')
    .optional()
    .isIn(RESOURCE_STATUSES)
    .withMessage(`Status must be one of: ${RESOURCE_STATUSES.join(', ')}.`),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required.'),
  body('description').optional().trim().isLength({ max: 500 }),
  body('specs').optional().trim().isLength({ max: 300 }),
];

export const updateResourceValidator = [
  body('name').optional().trim().isLength({ min: 2, max: 120 }),
  body('code').optional().trim().isLength({ min: 2, max: 32 }),
  body('category').optional().isIn(RESOURCE_CATEGORIES),
  body('condition').optional().isIn(RESOURCE_CONDITIONS),
  body('status').optional().isIn(RESOURCE_STATUSES),
  body('location').optional().trim().notEmpty(),
  body('description').optional().trim().isLength({ max: 500 }),
  body('specs').optional().trim().isLength({ max: 300 }),
];
