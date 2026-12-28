/**
 * 知识库领域类型：只描述业务数据，不依赖 Express / Zod / 具体存储。
 * HTTP 层的 Zod schema 解析结果会在 Controller 中收敛为这里的 Input 类型。
 */
export interface KnowledgeBase {
  id: string;
  name: string;
  description: string | null;
  createdAt: string; // ISO 8601 字符串，便于 JSON 序列化
  updatedAt: string;
}

export interface CreateKnowledgeBaseInput {
  name: string;
  description?: string;
}

export interface UpdateKnowledgeBaseInput {
  name?: string;
  /** null 表示显式清空描述；undefined 表示不修改该字段 */
  description?: string | null;
}

export interface ListKnowledgeBaseFilter {
  /** 按名称或描述做不区分大小写的模糊匹配 */
  q?: string;
}
