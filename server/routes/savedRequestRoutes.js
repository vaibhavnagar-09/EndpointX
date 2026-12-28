import { Router } from 'express';
import {
  createSavedRequest,
  deleteSavedRequest,
  getSavedRequest,
  listSavedRequests,
  updateSavedRequest,
} from '../controllers/savedRequestController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createSavedRequestSchema,
  idParamSchema,
  updateSavedRequestSchema,
} from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/', listSavedRequests);
router.post('/', validate(createSavedRequestSchema), createSavedRequest);
router.get('/:id', validate(idParamSchema), getSavedRequest);
router.patch('/:id', validate(updateSavedRequestSchema), updateSavedRequest);
router.delete('/:id', validate(idParamSchema), deleteSavedRequest);

export default router;
