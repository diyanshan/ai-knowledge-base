import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../errors/AppError';
import { logger } from '../utils/logger';

// 所有路由都没匹配到时，进入这个中间件
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `接口不存在：${req.method} ${req.path}`,
    },
  });
};

// Express 5 会自动把 async 路由中 reject 的 Promise 传到这里
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    logger.debug('validation.failed', { issues: err.issues });
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: '请求参数校验失败',
        details: err.issues,
      },
    });
    return;
  }

  // express.json() 收到非法 JSON 时会抛出一个带 status=400 的 SyntaxError
  if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    res.status(400).json({
      error: { code: 'INVALID_JSON', message: '请求体不是合法的 JSON' },
    });
    return;
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) logger.error('app.error', { error: err });
    else logger.debug('app.expected_error', { code: err.code, message: err.message });
    res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
    return;
  }

  // 未知异常只写服务端日志，不把堆栈暴露给客户端
  logger.error('unhandled.error', { error: err });
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: '服务器内部错误',
      ...(env.NODE_ENV === 'development'
        ? { stack: err instanceof Error ? err.stack : undefined }
        : {}),
    },
  });
};
