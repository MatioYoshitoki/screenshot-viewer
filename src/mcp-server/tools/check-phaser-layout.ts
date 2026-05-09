import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { runAnchorTests } from '../../visual-test/anchor-test.js';
import type { AnchorTestResult } from '../../types/index.js';

interface SceneConfig {
  name: string;
  url: string;
  canvasSelector: string;
  anchors: Array<{ name: string; x: number; y: number; width: number; height: number }>;
}

interface PhaserTestConfig {
  scenes: SceneConfig[];
}

export async function checkPhaserLayout(args: {
  scene: string;
  cwd?: string;
}): Promise<AnchorTestResult[]> {
  const cwd = args.cwd || process.cwd();
  const configPath = resolve(cwd, 'visual-test/scenarios.json');

  if (!existsSync(configPath)) {
    throw new Error(`场景配置不存在: ${configPath}`);
  }

  const config = JSON.parse(readFileSync(configPath, 'utf-8')) as PhaserTestConfig;
  const sceneConfig = config.scenes?.find((s) => s.name === args.scene);

  if (!sceneConfig) {
    throw new Error(`场景未找到: ${args.scene}`);
  }

  return runAnchorTests(
    {
      scene: args.scene,
      url: sceneConfig.url,
      canvasSelector: sceneConfig.canvasSelector,
      anchors: sceneConfig.anchors,
    },
    { cwd }
  );
}
