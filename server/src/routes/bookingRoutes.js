import { Router } from 'express';
import {
  checkAvailability,
  createBooking,
  getBookings,
  updateBookingStatus,
} from '../controllers/bookingController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createBookingValidator,
  updateBookingStatusValidator,
} from '../validators/bookingValidator.js';

const router = Router();

router.use(protect);

router.get('/', getBookings);
router.get('/check-availability', checkAvailability);
router.post('/', createBookingValidator, validate, createBooking);
router.patch('/:id/status', updateBookingStatusValidator, validate, updateBookingStatus);

export default router;
