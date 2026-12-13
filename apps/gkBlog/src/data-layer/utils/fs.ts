/**
 * 文件系统工具函数
 * 仅在 Next.js SSG 构建时（Node.js 环境）使用
 * 为 Cloudflare 边缘环境预留了适配接口
 */

import fs from "fs";
import path from "path";

import { FileSystemError } from "../errors";

/** 安全读取目录 */
export function safeReadDir(dirPath: string): string[] {
  try {
    return fs.readdirSync(dirPath);
  } catch (err) {
    throw new FileSystemError(`读取目录失败: ${dirPath}`, dirPath, {
      cause: err,
    });
  }
}

/** 安全读取文件内容 */
export function safeReadFile(filePath: string): string {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (err) {
    throw new FileSystemError(`读取文件失败: ${filePath}`, filePath, {
      cause: err,
    });
  }
}

/** 检查路径是否存在 */
export function safeExists(checkPath: string): boolean {
  try {
    return fs.existsSync(checkPath);
  } catch {
    return false;
  }
}

/** 检查路径是否为目录 */
export function safeIsDir(checkPath: string): boolean {
  try {
    return fs.statSync(checkPath).isDirectory();
  } catch {
    return false;
  }
}

/** 获取项目根目录路径 */
export function getProjectRoot(): string {
  return process.cwd();
}

/** 获取文章目录路径 */
export function getPostsDirectory(): string {
  return path.join(getProjectRoot(), "src/pages/blog");
}

/** 解析为绝对路径 */
export function toAbsolutePath(relativePath: string): string {
  return path.join(getProjectRoot(), relativePath);
}
