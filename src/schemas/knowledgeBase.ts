import { z } from 'zod';

/**
 * HTTP 边界的输入契约：strictObject 会拒绝未声明的多余字段，
 * 防止客户端额外塞入 role / isAdmin 之类的字段被静默忽略。
 */
export const createKnowledgeBaseSchema = z.strictObject({
  name: z
    .string({ error: '名称必须是字符串' })
    .trim()
    .min(1, '名称不能为空')
    .max(80, '名称最多 80 个字符'),
  description: z
    .string({ error: '描述必须是字符串' })
    .trim()
    .max(500, '描述最多 500 个字符')
    .optional(),
});

export const updateKnowledgeBaseSchema = z
  .strictObject({
    name: z
      .string({ error: '名称必须是字符串' })
      .trim()
      .min(1, '名称不能为空')
      .max(80, '名称最多 80 个字符')
      .optional(),
    description: z
      .string({ error: '描述必须是字符串' })
      .trim()
      .max(500, '描述最多 500 个字符')
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少提供一个待更新字段',
  });

export const listKnowledgeBaseQuerySchema = z.strictObject({
  q: z.string().trim().max(80, '搜索词最多 80 个字符').optional(),
});

export const knowledgeBaseIdSchema = z.string().uuid('知识库 ID 必须是 UUID');
