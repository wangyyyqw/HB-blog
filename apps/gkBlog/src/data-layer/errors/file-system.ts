import { DataLayerError, ErrorCode } from "./base";

/** 文件系统错误 */
export class FileSystemError extends DataLayerError {
  public readonly filePath?: string;

  constructor(message: string, filePath?: string, options?: { cause?: unknown }) {
    super(message, ErrorCode.FILE_SYSTEM_ERROR, {
      cause: options?.cause,
      context: filePath ? { filePath } : undefined,
    });
    this.name = "FileSystemError";
    this.filePath = filePath;
  }
}
