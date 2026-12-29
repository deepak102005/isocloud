import http from 'node:http';
import { env } from './config/environment.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createApp } from './app.js';
import { initSocketServer } from './sockets/socketServer.js';
import { workerSupervisor } from './runtime/index.js';
import { logger } from './utils/logger.js';

async function startServer() {
  await connectDatabase();
  const app = createApp();
  const httpServer = http.createServer(app);
  initSocketServer(httpServer);

  httpServer.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'IsoCloud backend listening');
  });

  const shutdown = async (signal) => {
    logger.info({ signal }, 'Shutting down IsoCloud backend');
    httpServer.close();
    await workerSupervisor.shutdown();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.fatal({ err: err.message }, 'Failed to start IsoCloud backend');
  process.exit(1);
});
