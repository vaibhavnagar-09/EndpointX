import { Router } from 'express';
import {
  createMonitor,
  deleteMonitor,
  getMonitor,
  getMonitorChecks,
  listMonitors,
  pauseMonitor,
  resumeMonitor,
  triggerMonitorCheck,
  updateMonitor,
} from '../controllers/monitorController.js';
import { protect } from '../middleware/authMiddleware.js';
import { executeLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  createMonitorSchema,
  idParamSchema,
  updateMonitorSchema,
} from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/', listMonitors);
router.post('/', validate(createMonitorSchema), createMonitor);
router.get('/:id', validate(idParamSchema), getMonitor);
router.patch('/:id', validate(updateMonitorSchema), updateMonitor);
router.post('/:id/pause', validate(idParamSchema), pauseMonitor);
router.post('/:id/resume', validate(idParamSchema), resumeMonitor);
router.post('/:id/run', executeLimiter, validate(idParamSchema), triggerMonitorCheck);
router.get('/:id/checks', validate(idParamSchema), getMonitorChecks);
router.delete('/:id', validate(idParamSchema), deleteMonitor);

export default router;
