import { Router } from 'express';
import { list, rollback, updateStatus } from '../controllers/deployments.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { rollbackSchema, deploymentStatusSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.post('/:id/rollback', validateBody(rollbackSchema), rollback);
router.patch('/:id/status', validateBody(deploymentStatusSchema), updateStatus);

export default router;
