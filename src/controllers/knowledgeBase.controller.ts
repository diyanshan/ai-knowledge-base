import type { Request, Response } from 'express';
import {
  createKnowledgeBaseSchema,
  knowledgeBaseIdSchema,
  listKnowledgeBaseQuerySchema,
  updateKnowledgeBaseSchema,
} from '../schemas/knowledgeBase';
import type { KnowledgeBaseService } from '../services/knowledgeBase.service';

/**
 * Controller 只做三件事：解析并校验 HTTP 输入、调用 Service、把结果写成 HTTP 响应。
 * parse() 抛出的 ZodError 会由 Express 5 自动交给全局 errorHandler。
 */
export function createKnowledgeBaseController(service: KnowledgeBaseService) {
  return {
    create: async (req: Request, res: Response): Promise<void> => {
      const input = createKnowledgeBaseSchema.parse(req.body);
      const created = await service.create(input);
      res.status(201).json({ data: created });
    },

    list: async (req: Request, res: Response): Promise<void> => {
      const filter = listKnowledgeBaseQuerySchema.parse(req.query);
      const items = await service.list(filter);
      res.status(200).json({ data: items });
    },

    getById: async (req: Request, res: Response): Promise<void> => {
      const id = knowledgeBaseIdSchema.parse(req.params.id);
      const item = await service.getById(id);
      res.status(200).json({ data: item });
    },

    update: async (req: Request, res: Response): Promise<void> => {
      const id = knowledgeBaseIdSchema.parse(req.params.id);
      const patch = updateKnowledgeBaseSchema.parse(req.body);
      const updated = await service.update(id, patch);
      res.status(200).json({ data: updated });
    },

    remove: async (req: Request, res: Response): Promise<void> => {
      const id = knowledgeBaseIdSchema.parse(req.params.id);
      await service.remove(id);
      res.status(204).send();
    },
  };
}
