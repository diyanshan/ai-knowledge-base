import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';
import type { KnowledgeBaseRepository } from '../repositories/knowledgeBase.repository';
import type {
  CreateKnowledgeBaseInput,
  KnowledgeBase,
  ListKnowledgeBaseFilter,
  UpdateKnowledgeBaseInput,
} from '../types/knowledge-base';
import { logger } from '../utils/logger';

/** 系统保留名称，避免与未来的默认知识库或路由冲突 */
const RESERVED_NAMES = new Set(['default', 'system', 'admin']);
const CONTROL_CHAR_PATTERN = /[\u0000-\u001F\u007F]/;

export class KnowledgeBaseService {
  constructor(private readonly repository: KnowledgeBaseRepository) {}

  async create(input: CreateKnowledgeBaseInput): Promise<KnowledgeBase> {
    // 领域规则放在 Service，任何调用方（HTTP / 脚本 / 定时任务）都绕不过去
    this.assertValidName(input.name);
    await this.assertNameAvailable(input.name);

    const created = await this.repository.create(input);
    logger.info('knowledge_base.created', {
      knowledgeBaseId: created.id,
      name: created.name,
    });
    return created;
  }

  async list(filter: ListKnowledgeBaseFilter = {}): Promise<KnowledgeBase[]> {
    return this.repository.findAll(filter);
  }

  async getById(id: string): Promise<KnowledgeBase> {
    const found = await this.repository.findById(id);
    if (!found) throw new NotFoundError(`知识库不存在：${id}`, 'KB_NOT_FOUND');
    return found;
  }

  async update(id: string, patch: UpdateKnowledgeBaseInput): Promise<KnowledgeBase> {
    const existing = await this.getById(id);

    if (patch.name !== undefined && patch.name.trim() !== existing.name) {
      this.assertValidName(patch.name);
      await this.assertNameAvailable(patch.name, id);
    }

    const updated = await this.repository.update(id, patch);
    if (!updated) throw new NotFoundError(`知识库不存在：${id}`, 'KB_NOT_FOUND');

    logger.info('knowledge_base.updated', { knowledgeBaseId: id });
    return updated;
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.repository.delete(id);
    if (!deleted) throw new NotFoundError(`知识库不存在：${id}`, 'KB_NOT_FOUND');
    logger.info('knowledge_base.deleted', { knowledgeBaseId: id });
  }

  private assertValidName(name: string): void {
    const normalized = name.trim();
    if (!normalized) {
      throw new BadRequestError('知识库名称不能为空', 'INVALID_KB_NAME');
    }
    if (CONTROL_CHAR_PATTERN.test(normalized)) {
      throw new BadRequestError('知识库名称不能包含控制字符', 'INVALID_KB_NAME');
    }
    if (RESERVED_NAMES.has(normalized.toLowerCase())) {
      throw new BadRequestError(`“${normalized}”是保留名称，请更换`, 'INVALID_KB_NAME');
    }
  }

  private async assertNameAvailable(name: string, excludeId?: string): Promise<void> {
    const duplicate = await this.repository.findByName(name);
    if (duplicate && duplicate.id !== excludeId) {
      throw new ConflictError(`知识库名称已存在：${name.trim()}`, 'KB_NAME_EXISTS');
    }
  }
}
