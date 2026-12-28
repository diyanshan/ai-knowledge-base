import { randomUUID } from 'node:crypto';
import type {
  CreateKnowledgeBaseInput,
  KnowledgeBase,
  ListKnowledgeBaseFilter,
  UpdateKnowledgeBaseInput,
} from '../types/knowledge-base';

/**
 * 仓储接口：Service 只依赖这个抽象，不关心数据是内存、PostgreSQL 还是文件。
 * 方法全部返回 Promise，未来替换为真实数据库时 Service 一行都不用改。
 */
export interface KnowledgeBaseRepository {
  findAll(filter?: ListKnowledgeBaseFilter): Promise<KnowledgeBase[]>;
  findById(id: string): Promise<KnowledgeBase | null>;
  findByName(name: string): Promise<KnowledgeBase | null>;
  create(input: CreateKnowledgeBaseInput): Promise<KnowledgeBase>;
  update(id: string, patch: UpdateKnowledgeBaseInput): Promise<KnowledgeBase | null>;
  delete(id: string): Promise<boolean>;
}

/**
 * 内存实现：进程重启后数据丢失，仅用于当前阶段的本地开发与测试。
 * 返回对象副本，避免调用方直接修改仓储内部状态。
 */
export class InMemoryKnowledgeBaseRepository implements KnowledgeBaseRepository {
  constructor() {
    const now = new Date().toISOString();
    this.items.set('...uuid...', {
      id: '...uuid...',
      name: 'AI 工程笔记',
      description: '后端学习记录',
      createdAt: now,
      updatedAt: now,
    });
  }
  private readonly items = new Map<string, KnowledgeBase>();

  async findAll(filter: ListKnowledgeBaseFilter = {}): Promise<KnowledgeBase[]> {
    const keyword = filter.q?.toLowerCase();
    return [...this.items.values()]
      .filter((item) => {
        if (!keyword) return true;
        return (
          item.name.toLowerCase().includes(keyword) ||
          (item.description?.toLowerCase().includes(keyword) ?? false)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => ({ ...item }));
  }

  async findById(id: string): Promise<KnowledgeBase | null> {
    const item = this.items.get(id);
    return item ? { ...item } : null;
  }

  /** 名称大小写不敏感匹配，与后续数据库的 lower(name) 索引语义保持一致 */
  async findByName(name: string): Promise<KnowledgeBase | null> {
    const target = name.trim().toLowerCase();
    for (const item of this.items.values()) {
      if (item.name.toLowerCase() === target) return { ...item };
    }
    return null;
  }

  async create(input: CreateKnowledgeBaseInput): Promise<KnowledgeBase> {
    const now = new Date().toISOString();
    const item: KnowledgeBase = {
      id: randomUUID(),
      name: input.name.trim(),
      description: input.description?.trim() || null,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(item.id, item);
    return { ...item };
  }

  async update(id: string, patch: UpdateKnowledgeBaseInput): Promise<KnowledgeBase | null> {
    const existing = this.items.get(id);
    if (!existing) return null;

    const updated: KnowledgeBase = {
      ...existing,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      description:
        patch.description !== undefined
          ? patch.description?.trim() || null
          : existing.description,
      updatedAt: new Date().toISOString(),
    };
    this.items.set(id, updated);
    return { ...updated };
  }

  async delete(id: string): Promise<boolean> {
    return this.items.delete(id);
  }
}
