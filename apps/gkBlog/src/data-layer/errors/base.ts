/**
 * 数据层统一错误类型
 * 提供结构化的错误分类，便于上层调用者进行差异化处理
 */

/** 错误代码枚举 */
export enum ErrorCode {
  /** 数据未找到 */
  NOT_FOUND = "NOT_FOUND",
  /** 数据验证失败 */
  VALIDATION_ERROR = "VALIDATION_ERROR",
  /** 文件系统操作错误 */
  FILE_SYSTEM_ERROR = "FILE_SYSTEM_ERROR",
  /** 网络请求错误 */
  NETWORK_ERROR = "NETWORK_ERROR",
  /** 外部服务错误 */
  EXTERNAL_SERVICE_ERROR = "EXTERNAL_SERVICE_ERROR",
  /** 权限不足 */
  UNAUTHORIZED = "UNAUTHORIZED",
  /** 数据操作冲突 */
  CONFLICT = "CONFLICT",
  /** 内部未知错误 */
  INTERNAL_ERROR = "INTERNAL_ERROR",
}

/** 基础数据层错误 */
export class DataLayerError extends Error {
  public readonly code: ErrorCode;

  public readonly cause?: unknown;

  public readonly context?: Record<string, unknown>;

  constructor(
    message: string,
    code: ErrorCode = ErrorCode.INTERNAL_ERROR,
    options?: {
      cause?: unknown;
      context?: Record<string, unknown>;
    },
  ) {
    super(message);
    this.name = "DataLayerError";
    this.code = code;
    this.cause = options?.cause;
    this.context = options?.context;
  }

  /** 转换为可序列化的 JSON 对象 */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      context: this.context,
    };
  }
}
