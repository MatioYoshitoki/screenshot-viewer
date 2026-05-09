import type { StoryModule } from '../types/index.js';

/**
 * 在浏览器环境中扫描 stories 文件
 * 依赖 Vite 的 import.meta.glob
 */
export function loadStoryModules(): Record<string, StoryModule> {
  const raw = import.meta.glob('/src/ui/stories/**/*.stories.tsx', { eager: true });
  const modules: Record<string, StoryModule> = {};
  for (const [path, mod] of Object.entries(raw)) {
    const m = mod as Record<string, unknown>;
    if (m.meta && m.stories) {
      modules[path] = m as unknown as StoryModule;
    }
  }
  return modules;
}
