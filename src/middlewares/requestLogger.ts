import type { RequestHandler } from 'express';
import { logger } from '../utils/logger';

/**
 * 访问日志：在响应真正结束（finish）时才写，
 * 这样即使链路中发生异常，也能记录到最终的状态码与耗时。
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    logger.info('http.request', {
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    });
  });

  next();
};
