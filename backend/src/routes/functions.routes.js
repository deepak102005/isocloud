import { Router } from 'express';
import { list, getOne, create, update, remove, test, deploy, versions } from '../controllers/functions.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  createFunctionSchema,
  updateFunctionSchema,
  testFunctionSchema,
  deployFunctionSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', list);
router.post('/', validateBody(createFunctionSchema), create);
router.get('/:id', getOne);
router.put('/:id', validateBody(updateFunctionSchema), update);
router.delete('/:id', remove);
router.post('/:id/test', validateBody(testFunctionSchema), test);
router.post('/:id/deploy', validateBody(deployFunctionSchema), deploy);
router.get('/:id/versions', versions);

export default router;
