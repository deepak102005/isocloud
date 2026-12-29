import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/me', authenticate, (req, res) => {
  return sendSuccess(res, { data: { tenant: req.tenant.toJSON() } });
});

export default router;
