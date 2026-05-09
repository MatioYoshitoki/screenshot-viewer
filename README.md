# UI Toolkit

Phaser 4 + Solid.js UI 开发与验证工具包。

## 定位

一个**独立、可复用**的工具包，为游戏业务项目提供：
- **组件浏览器** — Story 驱动的组件预览与 Props 动态调节
- **视觉测试引擎** — 组件级像素比对、场景级布局回归、Canvas 锚点检查
- **MCP Server** — AI Agent 通过 MCP 协议调用，获取组件信息、截图、执行测试
- **CLI 工具** — 开发者本地一键启动浏览器、运行测试、管理基线

## 安装

```bash
# 在游戏项目中链接工具包
npm install file:../phaser-viewer --save-dev
```

或在游戏项目的 `package.json` 中：

```json
{
  "devDependencies": {
    "ui-toolkit": "file:../phaser-viewer"
  },
  "scripts": {
    "toolkit:dev": "ui-toolkit dev",
    "toolkit:test": "ui-toolkit test all",
    "toolkit:baseline": "ui-toolkit baseline create"
  }
}
```

## 快速开始

### 1. 编写故事文件

在游戏项目的 `src/ui/stories/` 下创建 `.stories.tsx` 文件：

```tsx
import type { StoryModule } from 'ui-toolkit';
import type { Component } from 'solid-js';

const MyButton: Component<{ label: string }> = (props) => {
  return <button>{props.label}</button>;
};

export const meta = {
  title: 'MyButton',
  description: '示例按钮',
  category: 'Base',
};

export const stories: StoryModule['stories'] = {
  Default: {
    name: 'Default',
    render: (props) => <MyButton {...(props as any)} />,
    args: { label: 'Hello' },
    argTypes: [
      { name: 'label', control: { type: 'text' }, defaultValue: 'Hello' },
    ],
  },
};
```

### 2. 启动组件浏览器

```bash
npx ui-toolkit dev -c ./path/to/game-project
```

浏览器打开 `http://localhost:5180`，左侧导航树，右侧预览区 + Props 面板。

### 3. 运行视觉测试

```bash
# 创建基线
npx ui-toolkit baseline create -c ./path/to/game-project

# 运行测试
npx ui-toolkit test all -c ./path/to/game-project

# 更新基线
npx ui-toolkit test all -c ./path/to/game-project --update
```

### 4. 启动 MCP Server

```bash
npx ui-toolkit mcp
```

AI Agent 配置示例：

```json
{
  "mcpServers": {
    "ui-toolkit": {
      "command": "npx",
      "args": ["ui-toolkit", "mcp"],
      "env": {
        "UI_TOOLKIT_CWD": "/path/to/game-project"
      }
    }
  }
}
```

## CLI 命令

| 命令 | 说明 |
| :--- | :--- |
| `ui-toolkit dev` | 启动组件浏览器（默认端口 5180） |
| `ui-toolkit test component` | 运行组件级视觉测试 |
| `ui-toolkit test layout` | 运行场景级布局测试 |
| `ui-toolkit test all` | 运行全部测试 |
| `ui-toolkit baseline create` | 创建/更新所有基线 |
| `ui-toolkit baseline clean` | 清理孤儿基线 |
| `ui-toolkit mcp` | 启动 MCP Server（stdio 模式） |

## MCP 工具

| 工具名 | 功能 |
| :--- | :--- |
| `list_components` | 列出所有组件及故事 |
| `get_component_props` | 获取组件 Props 元数据 |
| `get_component_screenshot` | 截图并返回 Base64 PNG |
| `run_layout_test` | 触发场景布局测试 |
| `check_phaser_layout` | 检查 Phaser 场景锚点 |

## 项目约定

| 约定 | 路径 | 说明 |
| :--- | :--- | :--- |
| Solid 组件故事 | `src/ui/stories/**/*.stories.tsx` | 按模板编写 |
| 布局测试配置 | `visual-test/scenarios.json` | 场景 URL、视口、锚点定义 |
| 基线图存储 | `visual-test/baselines/` | 工具自动管理 |
| 测试输出 | `visual-test/output/` | 截图、差异图 |

## 技术栈

- **Phaser 4** — 游戏引擎（组件类型依赖）
- **Solid.js 1.9** — UI 框架
- **Vite 5** — 构建与 Dev Server
- **Playwright** — 浏览器自动化与截图
- **pixelmatch** — 像素级图像比对
- **MCP SDK** — AI Agent 协议

## 许可证

MIT
