import { env, type Env } from '../config/env';

type LogLevel = Env['LOG_LEVEL'];

// 级别权重：低于配置阈值的日志直接丢弃
const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/** JSON.stringify 会把 Error 序列化成 {}，这里显式展开 */
function normalizeMeta(meta: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(meta).map(([key, value]) => [
      key,
      value instanceof Error
        ? { name: value.name, message: value.message, stack: value.stack }
        : value,
    ]),
  );
}

function write(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  if (LEVEL_WEIGHT[level] < LEVEL_WEIGHT[env.LOG_LEVEL]) return;

  const entry = JSON.stringify({
    level,
    time: new Date().toISOString(),
    message,
    ...(meta ? normalizeMeta(meta) : {}),
  });

  // error 走 stderr，其余走 stdout，方便容器环境分流采集
  const stream = level === 'error' ? process.stderr : process.stdout;
  stream.write(`${entry}\n`);
}

/** 结构化日志：一行一个 JSON 对象，便于 grep / 日志系统按字段检索 */
export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) => write('debug', message, meta),
  info: (message: string, meta?: Record<string, unknown>) => write('info', message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => write('warn', message, meta),
  error: (message: string, meta?: Record<string, unknown>) => write('error', message, meta),
};
