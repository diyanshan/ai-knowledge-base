import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '../src/utils/logger';

describe('结构化日志', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('输出单行 JSON，并正确序列化 Error 对象', () => {
    const write = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

    logger.error('test.error', { error: new Error('boom') });

    expect(write).toHaveBeenCalledTimes(1);
    const line = JSON.parse(String(write.mock.calls[0][0]));
    expect(line.level).toBe('error');
    expect(line.message).toBe('test.error');
    expect(line.error.message).toBe('boom');
    expect(typeof line.time).toBe('string');
  });

  it('默认 info 级别下过滤 debug 日志', () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

    logger.debug('不应输出');

    expect(write).not.toHaveBeenCalled();
  });
});
