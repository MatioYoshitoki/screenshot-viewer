import chalk from 'chalk';
import { BaselineManager } from '../visual-test/baseline-manager.js';

export interface BaselineOptions {
  cwd: string;
}

export async function runBaseline(action: string, options: BaselineOptions) {
  console.log(chalk.blue(`📸 基线管理: ${action}`));
  console.log(chalk.gray(`  项目目录: ${options.cwd}`));

  switch (action) {
    case 'create': {
      // 组件基线
      const { listComponents } = await import(
        '../mcp-server/tools/list-components.js'
      );
      const components = await listComponents({ cwd: options.cwd });

      if (components.length > 0) {
        const { runComponentTests } = await import(
          '../visual-test/component-test.js'
        );
        await runComponentTests(
          components.map((c) => c.name),
          { cwd: options.cwd, update: true }
        );
        console.log(chalk.green(`✅ 组件基线已更新 (${components.length} 个)`));
      }

      // 布局基线
      try {
        const { runLayoutTests } = await import('../visual-test/layout-test.js');
        await runLayoutTests({ cwd: options.cwd, update: true });
        console.log(chalk.green('✅ 布局基线已更新'));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('配置不存在')) {
          console.log(chalk.gray('ℹ️ 未找到布局测试配置，跳过'));
        } else {
          console.error(chalk.red(`❌ 布局基线更新失败: ${msg}`));
        }
      }

      console.log(chalk.green('\n📸 基线创建完成'));
      break;
    }

    case 'clean': {
      const { listComponents } = await import(
        '../mcp-server/tools/list-components.js'
      );
      const components = await listComponents({ cwd: options.cwd });
      const validNames = components.map((c) => c.name);

      const mgr = new BaselineManager({ cwd: options.cwd });
      const removed = mgr.cleanOrphanBaselines(validNames);

      console.log(chalk.green(`🧹 清理了 ${removed.length} 个孤儿基线`));
      break;
    }

    default:
      console.error(chalk.red(`未知操作: ${action}`));
      process.exit(1);
  }
}
