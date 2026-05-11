import { resolve } from 'path';
import chalk from 'chalk';
import { createUiToolkitServer } from './server.js';

export interface DevOptions {
  port: string;
  cwd: string[];
}

export async function startDevServer(options: DevOptions) {
  const port = parseInt(options.port, 10);
  const projects = options.cwd.map((d) => resolve(d));
  const server = await createUiToolkitServer({ projects, port });
  await server.listen();
  const actualPort = server.config.server.port;
  console.log(chalk.green(`🚀 组件浏览器已启动: http://localhost:${actualPort}`));
  for (const p of projects) {
    console.log(chalk.gray(`   项目: ${p}`));
  }
}
