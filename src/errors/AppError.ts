/**
 * 预期的业务异常：带有 HTTP 状态码和稳定的错误码。
 * 非预期异常（如数据库连接断开）不应使用此类，交由全局处理器兜底。
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly code: string = 'APP_ERROR',
  ) {
    super(message);
    this.name = 'AppError';
  }
}
