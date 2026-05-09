import { existsSync, mkdirSync, readdirSync, unlinkSync, copyFileSync } from 'fs';
import { dirname, join, resolve } from 'path';

/**
 * 基线图管理器
 */

export interface BaselineManagerOptions {
  cwd: string;
  baselineDir?: string;
}

export class BaselineManager {
  private baselineDir: string;

  constructor(options: BaselineManagerOptions) {
    this.baselineDir = resolve(options.cwd, options.baselineDir || 'visual-test/baselines');
    if (!existsSync(this.baselineDir)) {
      mkdirSync(this.baselineDir, { recursive: true });
    }
  }

  /** 获取基线路径 */
  getBaselinePath(name: string): string {
    return join(this.baselineDir, `${name}.png`);
  }

  /** 检查基线是否存在 */
  hasBaseline(name: string): boolean {
    return existsSync(this.getBaselinePath(name));
  }

  /** 创建/更新基线 */
  updateBaseline(name: string, screenshotPath: string): void {
    const target = this.getBaselinePath(name);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(screenshotPath, target);
  }

  /** 清理孤儿基线（只在 baselines 中存在但无对应测试的） */
  cleanOrphanBaselines(validNames: string[]): string[] {
    const removed: string[] = [];
    const validSet = new Set(validNames.map((n) => `${n}.png`));

    for (const file of readdirSync(this.baselineDir)) {
      if (!validSet.has(file)) {
        unlinkSync(join(this.baselineDir, file));
        removed.push(file);
      }
    }

    return removed;
  }
}
