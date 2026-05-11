# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目定位

这是一个**可复用的工具包**（`ui-toolkit`），安装到 Phaser 4 + Solid.js 游戏项目中，提供组件浏览器、视觉测试引擎和 MCP Server。工具包本身不包含游戏业务代码——故事文件、场景配置、基线图都存在于**游戏项目**中，由 Vite dev server 以游戏项目为 `root` 启动。

## 命令

```bash
npm run dev          # 启动组件浏览器（默认端口 6173）
npm run build        # tsc 编译到 dist/
npm run typecheck    # tsc --noEmit 类型检查
npm run test         # vitest run
npm run test:watch   # vitest watch
make start           # PM2 启动 dev server（生产化保活）
make stop            # PM2 停止
make restart         # PM2 重启
make logs            # PM2 日志
make status          # PM2 状态
```

## 架构概览

### CLI → Dev Server → 组件浏览器

```
CLI (src/cli/index.ts)
 ├─ dev     → ViteDevServer (src/cli/server.ts) 以游戏项目 cwd 为 root
 │            注入用 import.meta.glob 扫描 stories 的浏览器入口 (src/browser/entry.tsx)
 ├─ test    → 视觉测试调度 (src/cli/test.ts → src/visual-test/)
 ├─ baseline→ 基线管理 (src/cli/baseline.ts → src/visual-test/baseline-manager.ts)
 └─ mcp     → MCP Server (src/mcp-server/index.ts, stdio 传输)
```

### 组件浏览器（运行时）

`src/browser/entry.tsx` 在浏览器中通过 `import.meta.glob('/src/ui/stories/**/*.stories.tsx')` 动态加载游戏项目的所有 `.stories.tsx` 文件，左侧 StoryRouter 展示导航树，右侧渲染选中组件 + PropsPanel 动态调节参数。

### 视觉测试引擎（`src/visual-test/`）

- **component-test.ts** — 对单个组件截图，用 pixelmatch 做像素比对
- **layout-test.ts** — 从 `visual-test/scenarios.json` 读取场景 URL，多视口截图比对
- **anchor-test.ts** — 对 Phaser Canvas 指定锚点区域做局部比对
- **baseline-manager.ts** — `create` 生成基线图到 `visual-test/baselines/`，`clean` 清理孤儿基线

### MCP Server（`src/mcp-server/`）

暴露 6 个工具给 AI Agent：`list_components`, `get_component_props`, `get_component_screenshot`, `run_layout_test`, `check_phaser_layout`, `semantic_layout_check`。截图通过 Playwright（`utils/screenshot.ts`）在 headless Chromium 中完成，浏览器实例全局复用。

### Agent 模块（`src/agent/`）

提供系统提示词模板和 worktree 环境下的 MCP 配置，供 AI Agent 在隔离沙箱中调用工具包。

### 类型系统（`src/types/index.ts`）

核心类型：`StoryModule`（故事文件模块）、`Story`（单个故事）、`ArgType`（Props 控制元数据）、`VisualTestResult`、`LayoutTestResult`、`ScenePreview`。游戏项目中的 `.stories.tsx` 文件按 `StoryModule` 接口导出 `meta` 和 `stories`。

## 关键约定

- **工具包安装在游戏项目中**，dev server 以游戏项目目录为 root，故事文件路径 `src/ui/stories/**/*.stories.tsx` 相对于游戏项目
- **组件浏览器内部路径**（`/src/ui/dom/core/theme.css` 等）由游戏项目提供，工具包本身不包含 CSS 或 UI 组件
- **截图依赖 dev server 已运行**，MCP 工具会自动探测端口，未运行时启动临时 server
- **Playwright 浏览器实例**全局单例复用，进程退出时通过 `closeBrowser()` 清理
