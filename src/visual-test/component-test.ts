/**
 * 组件级像素比对
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { screenshotUrl } from '../mcp-server/utils/screenshot.js';
import { createUiToolkitServer } from '../cli/server.js';
import { BaselineManager } from './baseline-manager.js';
import type { VisualTestResult } from '../types/index.js';

export interface ComponentTestOptions {
  cwd: string;
  update?: boolean;
  threshold?: number;
  outputDir?: string;
}

export async function runComponentTests(
  componentNames: string[],
  options: ComponentTestOptions
): Promise<VisualTestResult[]> {
  const baselineMgr = new BaselineManager({ cwd: options.cwd });
  const outputDir = resolve(options.cwd, options.outputDir || 'visual-test/output');
  mkdirSync(outputDir, { recursive: true });

  // 启动临时 dev server 用于截图
  const server = await createUiToolkitServer({ projects: [options.cwd] });
  await server.listen();
  const port = server.config.server.port;

  const results: VisualTestResult[] = [];

  try {
    for (const name of componentNames) {
      const url = `http://localhost:${port}/?story=${encodeURIComponent(name)}::Default`;

      let screenshot: Buffer;
      try {
        screenshot = await screenshotUrl(url, {
          width: 1280,
          height: 720,
          selector: '#story-preview',
        });
      } catch (err) {
        results.push({
          name,
          passed: false,
          diffPercentage: 100,
          diffPixels: 0,
          screenshotPath: '',
          baselinePath: baselineMgr.getBaselinePath(name),
          error: `截图失败: ${err instanceof Error ? err.message : String(err)}`,
        });
        continue;
      }

      const screenshotPath = join(outputDir, `${name}.png`);
      writeFileSync(screenshotPath, screenshot);

      const baselinePath = baselineMgr.getBaselinePath(name);

      if (!existsSync(baselinePath)) {
        if (options.update) {
          baselineMgr.updateBaseline(name, screenshotPath);
          results.push({
            name,
            passed: true,
            diffPercentage: 0,
            diffPixels: 0,
            screenshotPath,
            baselinePath,
          });
        } else {
          results.push({
            name,
            passed: false,
            diffPercentage: 100,
            diffPixels: 0,
            screenshotPath,
            baselinePath,
            error: '基线不存在（使用 --update 创建）',
          });
        }
        continue;
      }

      const img1 = PNG.sync.read(readFileSync(baselinePath));
      const img2 = PNG.sync.read(screenshot);

      if (img1.width !== img2.width || img1.height !== img2.height) {
        results.push({
          name,
          passed: false,
          diffPercentage: 100,
          diffPixels: 0,
          screenshotPath,
          baselinePath,
          error: `尺寸不匹配: ${img1.width}x${img1.height} vs ${img2.width}x${img2.height}`,
        });
        continue;
      }

      const diff = new PNG({ width: img1.width, height: img1.height });
      const diffPixels = pixelmatch(img1.data, img2.data, diff.data, img1.width, img1.height, {
        threshold: options.threshold || 0.1,
      });

      const totalPixels = img1.width * img1.height;
      const diffPercentage = (diffPixels / totalPixels) * 100;
      const passed = diffPercentage < 0.1;

      const diffPath = join(outputDir, `${name}-diff.png`);
      writeFileSync(diffPath, PNG.sync.write(diff));

      if (options.update) {
        baselineMgr.updateBaseline(name, screenshotPath);
      }

      results.push({
        name,
        passed,
        diffPercentage,
        diffPixels,
        screenshotPath,
        baselinePath,
        diffPath,
      });
    }
  } finally {
    await server.close();
  }

  return results;
}
