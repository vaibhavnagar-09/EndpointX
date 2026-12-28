import { Router } from 'express';
import {
  clearHistory,
  deleteHistoryItem,
  getHistoryItem,
  listHistory,
} from '../controllers/historyController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { idParamSchema } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/', listHistory);
router.get('/:id', validate(idParamSchema), getHistoryItem);
router.delete('/:id', validate(idParamSchema), deleteHistoryItem);
router.delete('/', clearHistory);

export default router;
