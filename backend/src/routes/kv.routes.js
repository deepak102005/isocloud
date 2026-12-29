import { Router } from 'express';
import { list, getOne, upsert, remove } from '../controllers/kv.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { upsertKvSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.get('/:key', getOne);
router.put('/:key', validateBody(upsertKvSchema), upsert);
router.delete('/:key', remove);

export default router;
