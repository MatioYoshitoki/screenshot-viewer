#!/usr/bin/env node
import { Command } from 'commander';

const program = new Command();

program
  .name('ui-toolkit')
  .description('Phaser 4 + Solid.js UI 开发与验证工具包')
  .version('0.1.0');

program
  .command('dev')
  .description('启动组件浏览器（支持多项目）')
  .option('-p, --port <port>', '指定端口', '6172')
  .option('-c, --cwd <cwd...>', '游戏项目根目录（支持多个）', [process.cwd()])
  .action(async (options) => {
    const { startDevServer } = await import('./dev.js');
    await startDevServer(options);
  });

program
  .command('test')
  .description('运行视觉测试')
  .argument('<type>', '测试类型: component | layout | all')
  .option('-c, --cwd <cwd>', '游戏项目根目录', process.cwd())
  .option('-u, --update', '更新基线图', false)
  .action(async (type, options) => {
    const { runTest } = await import('./test.js');
    await runTest(type, options);
  });

program
  .command('baseline')
  .description('管理基线图')
  .argument('<action>', '操作: create | clean')
  .option('-c, --cwd <cwd>', '游戏项目根目录', process.cwd())
  .action(async (action, options) => {
    const { runBaseline } = await import('./baseline.js');
    await runBaseline(action, options);
  });

program
  .command('mcp')
  .description('启动 MCP Server')
  .option('-p, --port <port>', '指定端口（SSE 模式）')
  .action(async (options) => {
    const { startMcpServer } = await import('../mcp-server/index.js');
    await startMcpServer(options);
  });

program
  .command('flutter:scan')
  .description('扫描 Flutter 项目，生成 widget 故事文件和 registry')
  .option('-f, --flutter-project <path>', 'Flutter 项目的 lib 目录路径', 'lib')
  .option('-c, --cwd <cwd>', '游戏项目根目录', process.cwd())
  .action(async (options) => {
    const { runFlutterScan } = await import('./flutter-scan.js');
    await runFlutterScan(options);
  });

program.parse();
