import { Router } from 'express';
import { updateProfile, changePassword } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { updateProfileSchema, changePasswordSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.patch('/me', validateBody(updateProfileSchema), updateProfile);
router.post('/me/change-password', validateBody(changePasswordSchema), changePassword);

export default router;
