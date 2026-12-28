import { Router } from 'express';
import { createKnowledgeBaseController } from '../controllers/knowledgeBase.controller';
import type { KnowledgeBaseService } from '../services/knowledgeBase.service';

/** 路由只负责 URL 与 HTTP 方法的映射，业务逻辑全部下沉到 Service */
export function createKnowledgeBaseRouter(service: KnowledgeBaseService): Router {
  const router = Router();
  const controller = createKnowledgeBaseController(service);

  router.post('/', controller.create);
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.patch('/:id', controller.update);
  router.delete('/:id', controller.remove);

  return router;
}
