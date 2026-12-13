import { Router } from 'express';
import {
  getMe,
  listStaffUsers,
  login,
  register,
} from '../controllers/authController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginValidator, registerValidator } from '../validators/authValidator.js';

const router = Router();

router.post('/register', registerValidator, validate, register);
router.post('/login', loginValidator, validate, login);
router.get('/me', protect, getMe);
router.get('/staff', protect, authorize('admin', 'staff'), listStaffUsers);

export default router;
