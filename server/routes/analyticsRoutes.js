import { Router } from 'express';
import {
  getComparison,
  getInsights,
  getOverview,
  getTrends,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();
router.use(protect);

router.get('/overview', getOverview);
router.get('/trends', getTrends);
router.get('/comparison', getComparison);
router.get('/insights', getInsights);

export default router;
