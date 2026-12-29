import { Router } from 'express';
import { list, create, update, remove } from '../controllers/secrets.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { createSecretSchema, updateSecretSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.post('/', validateBody(createSecretSchema), create);
router.put('/:id', validateBody(updateSecretSchema), update);
router.delete('/:id', remove);

export default router;
