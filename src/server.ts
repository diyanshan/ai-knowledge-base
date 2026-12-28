import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(
    `[${env.APP_NAME}] 已启动：http://localhost:${env.PORT}/api/health (${env.NODE_ENV})`,
  );
});

function shutdown(signal: string) {
  console.log(`收到 ${signal}，正在关闭服务...`);
  server.close(() => {
    console.log('服务已关闭');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
