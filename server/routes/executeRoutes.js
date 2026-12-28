import { Router } from 'express';
import { executeRequest } from '../controllers/executeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { executeLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { executeRequestSchema } from '../utils/validators.js';

const router = Router();

router.post('/', protect, executeLimiter, validate(executeRequestSchema), executeRequest);

export default router;
