import express from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { requestLogger } from './middlewares/requestLogger';
import {
  InMemoryKnowledgeBaseRepository,
  type KnowledgeBaseRepository,
} from './repositories/knowledgeBase.repository';
import { createKnowledgeBaseRouter } from './routes/knowledgeBase';
import { healthRouter } from './routes/health';
import { KnowledgeBaseService } from './services/knowledgeBase.service';

export interface AppDependencies {
  /** 允许测试注入自定义仓储；不传则每次 createApp() 都得到全新的内存仓储 */
  knowledgeBaseRepository?: KnowledgeBaseRepository;
}

/**
 * 组合根（Composition Root）：在这里自底向上装配 Repository → Service → Router。
 * 只负责组装应用，不监听端口，测试可用 supertest 直接导入 createApp()。
 */
export function createApp(deps: AppDependencies = {}) {
  const app = express();

  // 不向响应头暴露 Express 版本信息
  app.disable('x-powered-by');
  // 解析 JSON 请求体，并限制体积防止超大 payload 打满内存
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger);

  const knowledgeBaseRepository =
    deps.knowledgeBaseRepository ?? new InMemoryKnowledgeBaseRepository();
  const knowledgeBaseService = new KnowledgeBaseService(knowledgeBaseRepository);

  app.use('/api/knowledge-bases', createKnowledgeBaseRouter(knowledgeBaseService));
  app.use('/api/health', healthRouter);

  // 兜底中间件必须放在所有路由之后
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
