import chalk from 'chalk';
import { runComponentTests } from '../visual-test/component-test.js';
import { runLayoutTests } from '../visual-test/layout-test.js';

export interface TestOptions {
  cwd: string;
  update: boolean;
}

export async function runTest(type: string, options: TestOptions) {
  console.log(chalk.blue(`🧪 运行视觉测试: ${type}`));
  console.log(chalk.gray(`  项目目录: ${options.cwd}`));
  console.log(chalk.gray(`  更新基线: ${options.update}`));

  switch (type) {
    case 'component': {
      const { listComponents } = await import(
        '../mcp-server/tools/list-components.js'
      );
      const components = await listComponents({ cwd: options.cwd });
      const names = components.map((c) => c.name);

      if (names.length === 0) {
        console.log(chalk.yellow('未找到任何组件故事'));
        return;
      }

      const results = await runComponentTests(names, {
        cwd: options.cwd,
        update: options.update,
      });

      const passed = results.filter((r) => r.passed).length;
      const failed = results.filter((r) => !r.passed).length;

      console.log(chalk.green(`\n✅ 通过: ${passed}`));
      if (failed > 0) {
        console.log(chalk.red(`❌ 失败: ${failed}`));
        for (const r of results.filter((r) => !r.passed)) {
          console.log(
            chalk.red(
              `   - ${r.name}: ${r.error || `差异 ${r.diffPercentage.toFixed(2)}%`}`
            )
          );
        }
      }
      break;
    }

    case 'layout': {
      try {
        const results = await runLayoutTests({
          cwd: options.cwd,
          update: options.update,
        });
        const passed = results.filter((r) => r.passed).length;
        const failed = results.filter((r) => !r.passed).length;

        console.log(chalk.green(`\n✅ 通过: ${passed}`));
        if (failed > 0) {
          console.log(chalk.red(`❌ 失败: ${failed}`));
          for (const r of results.filter((r) => !r.passed)) {
            console.log(
              chalk.red(
                `   - ${r.scenario}: ${r.error || '布局差异'}`
              )
            );
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('配置不存在')) {
          console.log(chalk.yellow('未找到布局测试配置 (visual-test/scenarios.json)'));
        } else {
          console.error(chalk.red(`布局测试失败: ${msg}`));
          process.exit(1);
        }
      }
      break;
    }

    case 'all': {
      await runTest('component', options);
      await runTest('layout', options);
      break;
    }

    default:
      console.error(chalk.red(`未知测试类型: ${type}`));
      process.exit(1);
  }
}
