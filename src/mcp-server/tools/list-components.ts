import fg from 'fast-glob';
const { glob } = fg;
import { resolve, relative } from 'path';
import type { ComponentInfo } from '../../types/index.js';

export async function listComponents(args: { cwd?: string }): Promise<ComponentInfo[]> {
  // 注册 tsx loader 以支持运行时导入 .tsx 文件
  await import('tsx');

  const cwd = args.cwd || process.cwd();
  const pattern = resolve(cwd, 'src/ui/stories/**/*.stories.tsx');
  const files = await glob(pattern);

  const components: ComponentInfo[] = [];

  for (const file of files) {
    const relPath = relative(cwd, file);
    const fileName = relative(resolve(cwd, 'src/ui/stories'), file);
    const name = fileName.replace(/\.stories\.tsx$/, '').replace(/\\/g, '/').replace(/\//g, '.');

    let stories: string[] = [];
    let category = 'Uncategorized';

    try {
      const mod = (await import(file)) as Record<string, unknown>;
      if (mod.stories) {
        stories = Object.keys(mod.stories as Record<string, unknown>);
      }
      if (mod.meta && typeof mod.meta === 'object' && mod.meta !== null) {
        const meta = mod.meta as Record<string, unknown>;
        if (typeof meta.category === 'string') category = meta.category;
      }
    } catch {
      // 如果无法动态导入（例如缺少 tsx loader），则仅返回文件信息
    }

    components.push({
      name,
      filePath: relPath,
      category,
      stories,
    });
  }

  return components;
}
