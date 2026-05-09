/**
 * 组件浏览器入口
 *
 * 负责：
 * - 扫描游戏项目 stories 文件
 * - 构建导航树
 * - 渲染 StoryRouter + PropsPanel
 */

export * from './stories.js';
export { default as StoryRouter } from './StoryRouter.jsx';
export { default as PropsPanel } from './PropsPanel.jsx';
