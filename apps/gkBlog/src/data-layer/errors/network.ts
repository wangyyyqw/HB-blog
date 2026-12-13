import { DataLayerError, ErrorCode } from "./base";

/** 网络请求错误 */
export class NetworkError extends DataLayerError {
  public readonly statusCode?: number;

  constructor(
    message: string,
    options?: { cause?: unknown; statusCode?: number; context?: Record<string, unknown> },
  ) {
    super(message, ErrorCode.NETWORK_ERROR, options);
    this.name = "NetworkError";
    this.statusCode = options?.statusCode;
  }
}
