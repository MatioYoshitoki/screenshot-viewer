/**
 * Canvas 锚点区域比对
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { extractCanvasData } from '../mcp-server/utils/extractor.js';
import { BaselineManager } from './baseline-manager.js';
import type { AnchorTestResult } from '../types/index.js';

export interface AnchorTestConfig {
  scene: string;
  url: string;
  canvasSelector: string;
  anchors: Array<{
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }>;
}

export async function runAnchorTests(
  config: AnchorTestConfig,
  options: { cwd: string; update?: boolean; outputDir?: string }
): Promise<AnchorTestResult[]> {
  const baselineMgr = new BaselineManager({ cwd: options.cwd, baselineDir: 'visual-test/baselines/anchors' });
  const outputDir = resolve(options.cwd, options.outputDir || 'visual-test/output/anchors');
  mkdirSync(outputDir, { recursive: true });

  // 获取整个 Canvas 的像素数据
  const canvasData = await extractCanvasData(config.url, config.canvasSelector);

  const results: AnchorTestResult[] = [];

  for (const anchor of config.anchors) {
    const baselinePath = baselineMgr.getBaselinePath(`${config.scene}-${anchor.name}`);

    // 从 Canvas 数据中裁剪锚点区域
    const regionBuffer = extractRegion(canvasData, anchor);
    const regionPng = new PNG({ width: anchor.width, height: anchor.height });
    regionPng.data = regionBuffer;
    const regionData = PNG.sync.write(regionPng);

    const screenshotPath = join(outputDir, `${config.scene}-${anchor.name}.png`);
    writeFileSync(screenshotPath, regionData);

    if (!existsSync(baselinePath)) {
      results.push({
        name: anchor.name,
        region: anchor,
        passed: false,
        diffPercentage: 100,
        error: '基线不存在',
      });
      continue;
    }

    const baselinePng = PNG.sync.read(readFileSync(baselinePath));
    const currentPng = PNG.sync.read(regionData);

    if (baselinePng.width !== currentPng.width || baselinePng.height !== currentPng.height) {
      results.push({
        name: anchor.name,
        region: anchor,
        passed: false,
        diffPercentage: 100,
        error: '尺寸不匹配',
      });
      continue;
    }

    const diff = new PNG({ width: anchor.width, height: anchor.height });
    const diffPixels = pixelmatch(
      baselinePng.data,
      currentPng.data,
      diff.data,
      anchor.width,
      anchor.height,
      { threshold: 0.1 }
    );

    const totalPixels = anchor.width * anchor.height;
    const diffPercentage = (diffPixels / totalPixels) * 100;
    const passed = diffPercentage < 0.5; // 锚点容差稍大

    if (options.update) {
      baselineMgr.updateBaseline(`${config.scene}-${anchor.name}`, screenshotPath);
    }

    results.push({
      name: anchor.name,
      region: anchor,
      passed,
      diffPercentage,
    });
  }

  return results;
}

function extractRegion(
  canvas: { width: number; height: number; data: Buffer },
  region: { x: number; y: number; width: number; height: number }
): Buffer {
  const dest = Buffer.alloc(region.width * region.height * 4);

  for (let row = 0; row < region.height; row++) {
    const srcY = region.y + row;
    const srcOffset = (srcY * canvas.width + region.x) * 4;
    const destOffset = row * region.width * 4;
    const length = region.width * 4;
    canvas.data.copy(dest, destOffset, srcOffset, srcOffset + length);
  }

  return dest;
}
