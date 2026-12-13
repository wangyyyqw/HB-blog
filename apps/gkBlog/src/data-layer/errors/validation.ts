import { DataLayerError, ErrorCode } from "./base";

/** 数据校验错误 */
export class ValidationError extends DataLayerError {
  public readonly issues?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    options?: {
      cause?: unknown;
      issues?: Array<{ field: string; message: string }>;
    },
  ) {
    super(message, ErrorCode.VALIDATION_ERROR, {
      cause: options?.cause,
      context: options?.issues ? { issues: options.issues } : undefined,
    });
    this.name = "ValidationError";
    this.issues = options?.issues;
  }
}
