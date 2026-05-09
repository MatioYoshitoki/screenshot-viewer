import { resolve } from 'path';
import fg from 'fast-glob';
const { glob } = fg;
import type { ArgType } from '../../types/index.js';

export async function getComponentProps(args: { component: string; cwd?: string }): Promise<ArgType[]> {
  // 注册 tsx loader 以支持运行时导入 .tsx 文件
  await import('tsx');

  const cwd = args.cwd || process.cwd();
  const pattern = resolve(cwd, 'src/ui/stories/**/*.stories.tsx');
  const files = await glob(pattern);

  // 组件名可能是 path.to.File 格式，转换为路径片段匹配
  const searchKey = args.component.toLowerCase();
  const targetFile = files.find((f) => {
    const fileName = f.toLowerCase().replace(/\\/g, '/');
    return fileName.includes(searchKey.replace(/\./g, '/')) || fileName.includes(searchKey);
  });

  if (!targetFile) {
    throw new Error(`Component not found: ${args.component}`);
  }

  try {
    const mod = (await import(targetFile)) as Record<string, unknown>;
    const stories = mod.stories as Record<string, { argTypes?: ArgType[]; args?: Record<string, unknown> }>;
    const firstStory = Object.values(stories)[0];

    const argTypes: ArgType[] = firstStory?.argTypes || [];

    // 如果没有 argTypes 但有 args，自动生成简单的 argTypes
    if (argTypes.length === 0 && firstStory?.args) {
      for (const [key, val] of Object.entries(firstStory.args)) {
        const type = typeof val;
        let control: ArgType['control'] = { type: 'text' };
        if (type === 'number') control = { type: 'number' };
        if (type === 'boolean') control = { type: 'boolean' };
        argTypes.push({ name: key, control, defaultValue: val });
      }
    }

    return argTypes;
  } catch (err) {
    throw new Error(`Failed to load component props: ${err instanceof Error ? err.message : String(err)}`);
  }
}
