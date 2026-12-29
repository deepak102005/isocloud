import { Router } from 'express';
import { dashboardSummary, telemetry, logs } from '../controllers/telemetry.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/dashboard/summary', dashboardSummary);
router.get('/telemetry', telemetry);
router.get('/telemetry/:id', telemetry);
router.get('/logs', logs);
router.get('/logs/:id', logs);

export default router;
