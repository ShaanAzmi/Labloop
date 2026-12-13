import { Router } from 'express';
import {
  archiveResource,
  createResource,
  getResourceById,
  getResources,
  updateResource,
} from '../controllers/resourceController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createResourceValidator,
  updateResourceValidator,
} from '../validators/resourceValidator.js';

const router = Router();

router.use(protect);

router.get('/', getResources);
router.get('/:id', getResourceById);
router.post(
  '/',
  authorize('admin', 'staff'),
  createResourceValidator,
  validate,
  createResource
);
router.patch(
  '/:id',
  authorize('admin', 'staff'),
  updateResourceValidator,
  validate,
  updateResource
);
router.delete('/:id', authorize('admin', 'staff'), archiveResource);

export default router;
