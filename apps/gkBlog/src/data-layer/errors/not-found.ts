import { DataLayerError, ErrorCode } from "./base";

/** 数据未找到错误 */
export class NotFoundError extends DataLayerError {
  constructor(entity: string, id: string, options?: { cause?: unknown }) {
    super(`未找到 ${entity}: ${id}`, ErrorCode.NOT_FOUND, options);
    this.name = "NotFoundError";
  }
}
