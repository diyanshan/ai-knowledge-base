import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

// 每个测试创建独立应用实例 = 独立内存仓储，避免用例之间数据串扰
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  app = createApp();
});

describe('POST /api/knowledge-bases', () => {
  it('创建知识库并返回 201 与完整实体', async () => {
    const res = await request(app)
      .post('/api/knowledge-bases')
      .send({ name: '  AI 工程笔记  ', description: ' 后端学习记录 ' });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      name: 'AI 工程笔记',
      description: '后端学习记录',
    });
    expect(res.body.data.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(new Date(res.body.data.createdAt).toISOString()).toBe(res.body.data.createdAt);
    expect(res.body.data.updatedAt).toBe(res.body.data.createdAt);
  });

  it('缺少 name 时返回 400 VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/knowledge-bases').send({ description: '无名称' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('拒绝未声明的多余字段', async () => {
    const res = await request(app)
      .post('/api/knowledge-bases')
      .send({ name: '合法名称', isAdmin: true });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('保留名称与控制字符由 Service 拦截为 400 INVALID_KB_NAME', async () => {
    const reserved = await request(app).post('/api/knowledge-bases').send({ name: 'Default' });
    expect(reserved.status).toBe(400);
    expect(reserved.body.error.code).toBe('INVALID_KB_NAME');

    const controlChar = await request(app)
      .post('/api/knowledge-bases')
      .send({ name: '合法\t名称' });
    expect(controlChar.status).toBe(400);
    expect(controlChar.body.error.code).toBe('INVALID_KB_NAME');
  });

  it('名称重复（忽略大小写）时返回 409 KB_NAME_EXISTS', async () => {
    await request(app).post('/api/knowledge-bases').send({ name: 'AI Notes' });
    const res = await request(app).post('/api/knowledge-bases').send({ name: 'ai notes' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('KB_NAME_EXISTS');
  });

  it('非法 JSON 请求体返回 400 INVALID_JSON', async () => {
    const res = await request(app)
      .post('/api/knowledge-bases')
      .set('Content-Type', 'application/json')
      .send('{bad json');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('知识库 CRUD 完整链路', () => {
  it('创建 → 列表 → 详情 → 更新 → 删除', async () => {
    const created = await request(app)
      .post('/api/knowledge-bases')
      .send({ name: '前端知识库', description: 'Vue 与 TypeScript' });
    const id: string = created.body.data.id;

    const list = await request(app).get('/api/knowledge-bases');
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0].id).toBe(id);

    const search = await request(app).get('/api/knowledge-bases').query({ q: 'typescript' });
    expect(search.body.data).toHaveLength(1);

    const emptySearch = await request(app).get('/api/knowledge-bases').query({ q: 'rust' });
    expect(emptySearch.body.data).toHaveLength(0);

    const detail = await request(app).get(`/api/knowledge-bases/${id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.name).toBe('前端知识库');

    const patched = await request(app)
      .patch(`/api/knowledge-bases/${id}`)
      .send({ name: '前端与全栈', description: null });
    expect(patched.status).toBe(200);
    expect(patched.body.data).toMatchObject({ name: '前端与全栈', description: null });

    const removed = await request(app).delete(`/api/knowledge-bases/${id}`);
    expect(removed.status).toBe(204);

    const afterDelete = await request(app).get(`/api/knowledge-bases/${id}`);
    expect(afterDelete.status).toBe(404);
    expect(afterDelete.body.error.code).toBe('KB_NOT_FOUND');
  });

  it('更新空对象、非法 ID 与重复名称分别返回对应错误', async () => {
    const first = await request(app).post('/api/knowledge-bases').send({ name: '知识库 A' });
    const second = await request(app).post('/api/knowledge-bases').send({ name: '知识库 B' });
    const firstId = first.body.data.id;
    const secondId = second.body.data.id;

    const emptyPatch = await request(app).patch(`/api/knowledge-bases/${firstId}`).send({});
    expect(emptyPatch.status).toBe(400);

    const badId = await request(app).get('/api/knowledge-bases/not-a-uuid');
    expect(badId.status).toBe(400);
    expect(badId.body.error.code).toBe('VALIDATION_ERROR');

    const duplicatePatch = await request(app)
      .patch(`/api/knowledge-bases/${firstId}`)
      .send({ name: '知识库 B' });
    expect(duplicatePatch.status).toBe(409);
    expect(duplicatePatch.body.error.code).toBe('KB_NAME_EXISTS');

    const missingPatch = await request(app)
      .patch('/api/knowledge-bases/00000000-0000-4000-8000-000000000000')
      .send({ name: '新名字' });
    expect(missingPatch.status).toBe(404);

    // 修改为自身当前名称不应触发冲突
    const selfPatch = await request(app)
      .patch(`/api/knowledge-bases/${secondId}`)
      .send({ name: '知识库 B', description: '补充说明' });
    expect(selfPatch.status).toBe(200);
  });

  it('删除不存在的知识库返回 404', async () => {
    const res = await request(app).delete('/api/knowledge-bases/00000000-0000-4000-8000-000000000000');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('KB_NOT_FOUND');
  });
});
