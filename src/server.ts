import { createApp } from './app';
import { env } from './config/env';
import { logger } from './utils/logger';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info('server.started', {
    app: env.APP_NAME,
    url: `http://localhost:${env.PORT}/api/health`,
    env: env.NODE_ENV,
    logLevel: env.LOG_LEVEL,
  });
});

function shutdown(signal: string) {
  logger.info('server.shutting_down', { signal });
  server.close(() => {
    logger.info('server.stopped');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
