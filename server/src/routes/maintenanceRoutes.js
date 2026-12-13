import { Router } from 'express';
import {
  createMaintenanceTicket,
  getMaintenanceTickets,
  updateMaintenanceTicket,
} from '../controllers/maintenanceController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createMaintenanceValidator,
  updateMaintenanceValidator,
} from '../validators/maintenanceValidator.js';

const router = Router();

router.use(protect);

router.get('/', getMaintenanceTickets);
router.post('/', createMaintenanceValidator, validate, createMaintenanceTicket);
router.patch(
  '/:id',
  authorize('admin', 'staff'),
  updateMaintenanceValidator,
  validate,
  updateMaintenanceTicket
);

export default router;
