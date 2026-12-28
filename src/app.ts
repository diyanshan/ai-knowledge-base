import express from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { healthRouter } from './routes/health';

/**
 * 只负责组装应用，不监听端口。
 * 这样测试可以用 supertest 直接导入 createApp()，无需启动真实服务器。
 */
export function createApp() {
  const app = express();

  // 不向响应头暴露 Express 版本信息
  app.disable('x-powered-by');
  // 解析 JSON 请求体，并限制体积防止超大 payload 打满内存
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/health', healthRouter);

  // 兜底中间件必须放在所有路由之后
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
