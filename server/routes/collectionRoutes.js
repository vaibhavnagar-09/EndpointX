import { Router } from 'express';
import {
  createCollection,
  deleteCollection,
  getCollection,
  listCollections,
  updateCollection,
} from '../controllers/collectionController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import {
  createCollectionSchema,
  idParamSchema,
  updateCollectionSchema,
} from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/', listCollections);
router.post('/', validate(createCollectionSchema), createCollection);
router.get('/:id', validate(idParamSchema), getCollection);
router.patch('/:id', validate(updateCollectionSchema), updateCollection);
router.delete('/:id', validate(idParamSchema), deleteCollection);

export default router;
