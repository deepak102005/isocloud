import { Router } from 'express';
import { start, getJob, cancelJob } from '../controllers/stressTest.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { stressTestSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.post('/:id', validateBody(stressTestSchema), start);
router.get('/jobs/:jobId', getJob);
router.post('/jobs/:jobId/cancel', cancelJob);

export default router;
