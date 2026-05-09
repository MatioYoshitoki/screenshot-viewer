import { checkLayoutWithVlm } from '../../agent/vlm.js';
import { getComponentScreenshot } from './get-component-screenshot.js';
import { screenshotUrl } from '../utils/screenshot.js';
import type { VlmCheckResult } from '../../agent/vlm.js';

export async function semanticLayoutCheck(args: {
  description: string;
  component?: string;
  story?: string;
  scene?: string;
  cwd?: string;
  props?: Record<string, unknown>;
}): Promise<VlmCheckResult> {
  const cwd = args.cwd || process.cwd();
  let imageBase64: string;

  if (args.component) {
    // 组件截图
    const result = await getComponentScreenshot({
      component: args.component,
      story: args.story || 'Default',
      cwd,
      props: args.props ?? {},
    });
    imageBase64 = result.base64;
  } else if (args.scene) {
    // 场景截图：读取 scenarios.json 获取 URL
    const { resolve } = await import('path');
    const { existsSync, readFileSync } = await import('fs');
    const configPath = resolve(cwd, 'visual-test/scenarios.json');

    if (!existsSync(configPath)) {
      throw new Error(`场景配置不存在: ${configPath}`);
    }

    const config = JSON.parse(readFileSync(configPath, 'utf-8')) as {
      scenarios?: Array<{ label: string; url: string }>;
    };
    const scenario = config.scenarios?.find((s) => s.label === args.scene);

    if (!scenario) {
      throw new Error(`场景未找到: ${args.scene}`);
    }

    const screenshot = await screenshotUrl(scenario.url, {
      width: 1280,
      height: 720,
      fullPage: true,
    });
    imageBase64 = screenshot.toString('base64');
  } else {
    throw new Error('必须提供 component 或 scene 参数之一');
  }

  return checkLayoutWithVlm({
    imageBase64,
    description: args.description,
  });
}
