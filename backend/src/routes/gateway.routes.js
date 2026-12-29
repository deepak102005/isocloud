import { Router } from 'express';
import { handleGatewayRequest } from '../controllers/gateway.controller.js';
import { gatewayRateLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

router.all('/:tenant/:slug', gatewayRateLimiter, handleGatewayRequest);

export default router;
