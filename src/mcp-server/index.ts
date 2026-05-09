/**
 * MCP Server 入口
 *
 * 暴露以下工具：
 * - list_components
 * - get_component_html
 * - get_component_screenshot
 * - get_component_props
 * - run_layout_test
 * - check_phaser_layout
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { closeBrowser } from './utils/screenshot.js';

const TOOLS: Tool[] = [
  {
    name: 'list_components',
    description: '列出游戏项目中所有已注册的 UI 组件及其故事',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: { type: 'string', description: '游戏项目根目录' },
      },
      required: [],
    },
  },
  {
    name: 'get_component_props',
    description: '获取指定组件的 Props 类型、默认值和注释说明',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: '组件名称' },
        cwd: { type: 'string', description: '游戏项目根目录' },
      },
      required: ['component'],
    },
  },
  {
    name: 'get_component_screenshot',
    description: '对指定故事截图并返回 Base64 编码的 PNG',
    inputSchema: {
      type: 'object',
      properties: {
        component: { type: 'string', description: '组件名称' },
        story: { type: 'string', description: '故事名称' },
        cwd: { type: 'string', description: '游戏项目根目录' },
        props: { type: 'object', description: '覆盖默认 props' },
      },
      required: ['component', 'story'],
    },
  },
  {
    name: 'run_layout_test',
    description: '触发场景布局视觉测试，返回通过/失败及差异图路径',
    inputSchema: {
      type: 'object',
      properties: {
        scenario: { type: 'string', description: '场景名称' },
        cwd: { type: 'string', description: '游戏项目根目录' },
      },
      required: [],
    },
  },
  {
    name: 'check_phaser_layout',
    description: '检查 Phaser 场景锚点区域，返回每个区域的比对得分',
    inputSchema: {
      type: 'object',
      properties: {
        scene: { type: 'string', description: '场景名称' },
        cwd: { type: 'string', description: '游戏项目根目录' },
      },
      required: ['scene'],
    },
  },
  {
    name: 'semantic_layout_check',
    description: '使用 VLM 对组件或场景截图进行语义布局检查',
    inputSchema: {
      type: 'object',
      properties: {
        description: { type: 'string', description: '自然语言描述布局期望' },
        component: { type: 'string', description: '组件名称（与 scene 二选一）' },
        story: { type: 'string', description: '故事名称，默认 Default' },
        scene: { type: 'string', description: '场景名称（与 component 二选一）' },
        cwd: { type: 'string', description: '游戏项目根目录' },
        props: { type: 'object', description: '覆盖默认 props' },
      },
      required: ['description'],
    },
  },
];

export async function startMcpServer(options: { port?: string } = {}) {
  const server = new Server(
    { name: 'ui-toolkit-mcp', version: '0.1.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    switch (name) {
      case 'list_components': {
        const { listComponents } = await import('./tools/list-components.js');
        const result = await listComponents(args as { cwd?: string });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_component_props': {
        const { getComponentProps } = await import('./tools/get-component-props.js');
        const result = await getComponentProps(args as { component: string; cwd?: string });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'get_component_screenshot': {
        const { getComponentScreenshot } = await import('./tools/get-component-screenshot.js');
        const result = await getComponentScreenshot(
          args as { component: string; story: string; cwd?: string; props?: Record<string, unknown> }
        );
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'run_layout_test': {
        const { runLayoutTest } = await import('./tools/run-layout-test.js');
        const result = await runLayoutTest(args as { scenario?: string; cwd?: string });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'check_phaser_layout': {
        const { checkPhaserLayout } = await import('./tools/check-phaser-layout.js');
        const result = await checkPhaserLayout(args as { scene: string; cwd?: string });
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      case 'semantic_layout_check': {
        const { semanticLayoutCheck } = await import('./tools/semantic-layout-check.js');
        const result = await semanticLayoutCheck(
          args as {
            description: string;
            component?: string;
            story?: string;
            scene?: string;
            cwd?: string;
            props?: Record<string, unknown>;
          }
        );
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  });

  if (options.port) {
    // SSE 模式（预留）
    console.error(`SSE mode on port ${options.port} is not yet implemented. Falling back to stdio.`);
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);

  // 进程退出时关闭浏览器，避免资源泄漏
  process.once('exit', () => closeBrowser());
  process.once('SIGINT', () => {
    closeBrowser().finally(() => process.exit(0));
  });
  process.once('SIGTERM', () => {
    closeBrowser().finally(() => process.exit(0));
  });
}
