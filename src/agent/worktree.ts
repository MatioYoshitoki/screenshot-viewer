/**
 * Worktree 环境下的 MCP 配置管理
 *
 * 支持多 Agent 并行工作，每个 Worktree 使用独立端口，互不冲突。
 */

import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'fs';
import { join, resolve } from 'path';

export interface WorktreeConfig {
  /** Worktree 标识 */
  id: string;
  /** 游戏项目根目录 */
  cwd: string;
  /** MCP Server 端口（SSE 模式时有效） */
  port?: number;
  /** 组件浏览器端口 */
  browserPort?: number;
}

const WORKTREE_CONFIG_DIR = '.ui-toolkit/worktrees';

function getConfigPath(cwd: string): string {
  return resolve(cwd, WORKTREE_CONFIG_DIR, 'config.json');
}

/** 读取或初始化 Worktree 配置 */
export function loadWorktreeConfig(cwd: string): WorktreeConfig {
  const configPath = getConfigPath(cwd);
  if (existsSync(configPath)) {
    return JSON.parse(readFileSync(configPath, 'utf-8')) as WorktreeConfig;
  }
  return { id: 'default', cwd };
}

/** 保存 Worktree 配置 */
export function saveWorktreeConfig(cwd: string, config: WorktreeConfig): void {
  const configPath = getConfigPath(cwd);
  mkdirSync(join(configPath, '..'), { recursive: true });
  writeFileSync(configPath, JSON.stringify(config, null, 2));
}

/**
 * 为当前 Worktree 分配动态端口
 *
 * 如果已有配置则复用，否则从 startPort 开始查找可用端口。
 */
export function allocatePorts(
  cwd: string,
  startPort = 5180
): { mcpPort: number; browserPort: number } {
  const config = loadWorktreeConfig(cwd);

  if (config.port && config.browserPort) {
    return { mcpPort: config.port, browserPort: config.browserPort };
  }

  const browserPort = startPort;
  const mcpPort = startPort + 1;

  saveWorktreeConfig(cwd, { ...config, port: mcpPort, browserPort });

  return { mcpPort, browserPort };
}

/**
 * 生成 MCP Client 配置（供 AI Agent 使用）
 *
 * 返回符合 MCP 规范的 client 配置对象。
 */
export function generateMcpClientConfig(cwd: string): Record<string, unknown> {
  return {
    'ui-toolkit': {
      command: 'npx',
      args: ['ui-toolkit', 'mcp'],
      env: {
        UI_TOOLKIT_CWD: cwd,
      },
    },
  };
}

/**
 * 将 MCP 配置写入项目的 .ui-toolkit/mcp.json
 */
export function writeMcpConfig(cwd: string): void {
  const configDir = resolve(cwd, '.ui-toolkit');
  mkdirSync(configDir, { recursive: true });

  const config = {
    mcpServers: generateMcpClientConfig(cwd),
  };

  writeFileSync(join(configDir, 'mcp.json'), JSON.stringify(config, null, 2));
}
