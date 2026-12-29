import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { securityConfig } from './config/security.config.js';
import { isDatabaseReady } from './config/database.js';
import { isRuntimeAvailable, workerSupervisor } from './runtime/index.js';
import { apiRateLimiter } from './middleware/rateLimit.middleware.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import authRoutes from './routes/auth.routes.js';
import tenantsRoutes from './routes/tenants.routes.js';
import usersRoutes from './routes/users.routes.js';
import functionsRoutes from './routes/functions.routes.js';
import deploymentsRoutes from './routes/deployments.routes.js';
import telemetryRoutes from './routes/telemetry.routes.js';
import kvRoutes from './routes/kv.routes.js';
import secretsRoutes from './routes/secrets.routes.js';
import stressTestRoutes from './routes/stressTest.routes.js';
import gatewayRoutes from './routes/gateway.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: securityConfig.frontendUrl,
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '256kb' }));

  app.get('/health', (_req, res) => {
    const runtime = isRuntimeAvailable();
    res.status(200).json({
      success: true,
      message: 'IsoCloud API is healthy',
      data: {
        status: 'ok',
        runtimeAvailable: runtime.available,
        workerPool: workerSupervisor.getStatus(),
      },
    });
  });

  app.get('/ready', (_req, res) => {
    const dbReady = isDatabaseReady();
    const runtime = isRuntimeAvailable();
    const ready = dbReady && runtime.available;
    res.status(ready ? 200 : 503).json({
      success: ready,
      message: ready ? 'Service is ready' : 'Service is not ready',
      data: {
        database: dbReady ? 'connected' : 'disconnected',
        runtime: runtime.available ? 'available' : runtime.error,
      },
    });
  });

  app.use('/api', apiRateLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/tenants', tenantsRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/functions', functionsRoutes);
  app.use('/api/deployments', deploymentsRoutes);
  app.use('/api', telemetryRoutes);
  app.use('/api/kv', kvRoutes);
  app.use('/api/secrets', secretsRoutes);
  app.use('/api/stress-test', stressTestRoutes);

  app.use('/fn', gatewayRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
