import { Router } from 'express';
import {
  getActivityLogs,
  getAnalytics,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

router.get('/', getAnalytics);
router.get('/activity', getActivityLogs);

export default router;
