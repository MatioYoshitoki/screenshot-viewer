/**
 * 场景级布局比对（Playwright + pixelmatch 封装）
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { screenshotUrl } from '../mcp-server/utils/screenshot.js';
import { BaselineManager } from './baseline-manager.js';
import type { LayoutTestResult } from '../types/index.js';

export interface ScenarioConfig {
  label: string;
  url: string;
  selectors?: string[];
  viewports: Array<{ label: string; width: number; height: number }>;
}

export interface LayoutTestConfig {
  scenarios: ScenarioConfig[];
}

export async function runLayoutTests(options: {
  cwd: string;
  update?: boolean;
  outputDir?: string;
}): Promise<LayoutTestResult[]> {
  const configPath = resolve(options.cwd, 'visual-test/scenarios.json');
  if (!existsSync(configPath)) {
    throw new Error(
      `布局测试配置不存在: ${configPath}。请创建 visual-test/scenarios.json 文件。`
    );
  }

  const config: LayoutTestConfig = JSON.parse(readFileSync(configPath, 'utf-8'));
  const baselineMgr = new BaselineManager({
    cwd: options.cwd,
    baselineDir: 'visual-test/baselines/layout',
  });
  const outputDir = resolve(
    options.cwd,
    options.outputDir || 'visual-test/output/layout'
  );
  mkdirSync(outputDir, { recursive: true });

  const results: LayoutTestResult[] = [];

  for (const scenario of config.scenarios) {
    for (const viewport of scenario.viewports) {
      const testName = `${scenario.label}-${viewport.label}`;
      const baselinePath = baselineMgr.getBaselinePath(testName);

      try {
        const screenshot = await screenshotUrl(scenario.url, {
          width: viewport.width,
          height: viewport.height,
          fullPage: true,
        });

        const screenshotPath = join(outputDir, `${testName}.png`);
        writeFileSync(screenshotPath, screenshot);

        if (!existsSync(baselinePath)) {
          if (options.update) {
            baselineMgr.updateBaseline(testName, screenshotPath);
            results.push({ scenario: testName, viewport, passed: true });
          } else {
            results.push({
              scenario: testName,
              viewport,
              passed: false,
              error: '基线不存在（使用 --update 创建）',
            });
          }
          continue;
        }

        const img1 = PNG.sync.read(readFileSync(baselinePath));
        const img2 = PNG.sync.read(screenshot);

        if (img1.width !== img2.width || img1.height !== img2.height) {
          results.push({
            scenario: testName,
            viewport,
            passed: false,
            error: `尺寸不匹配: ${img1.width}x${img1.height} vs ${img2.width}x${img2.height}`,
          });
          continue;
        }

        const diff = new PNG({ width: img1.width, height: img1.height });
        const diffPixels = pixelmatch(
          img1.data,
          img2.data,
          diff.data,
          img1.width,
          img1.height,
          { threshold: 0.1 }
        );
        const totalPixels = img1.width * img1.height;
        const diffPercentage = (diffPixels / totalPixels) * 100;
        const passed = diffPercentage < 0.5;

        const diffPath = join(outputDir, `${testName}-diff.png`);
        writeFileSync(diffPath, PNG.sync.write(diff));

        if (options.update) {
          baselineMgr.updateBaseline(testName, screenshotPath);
        }

        results.push({ scenario: testName, viewport, passed, diffReport: diffPath });
      } catch (err) {
        results.push({
          scenario: testName,
          viewport,
          passed: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  return results;
}
