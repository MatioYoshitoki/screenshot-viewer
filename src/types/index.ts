/**
 * 共享类型定义
 */

import type { Component } from 'solid-js';

// ------------------------------------------------------------------
// Story 故事文件规范
// ------------------------------------------------------------------

/** 单个 Props 的控制类型 */
export type ArgTypeControl =
  | { type: 'text' }
  | { type: 'number'; min?: number; max?: number; step?: number }
  | { type: 'boolean' }
  | { type: 'select'; options: string[] }
  | { type: 'range'; min?: number; max?: number; step?: number };

/** Props 元数据 */
export interface ArgType {
  name: string;
  description?: string;
  defaultValue?: unknown;
  control: ArgTypeControl;
}

/** 单个 Story（组件的一种状态） */
export interface Story {
  /** 故事名称 */
  name: string;
  /** 渲染函数，接收动态 props */
  render: (props: Record<string, unknown>) => ReturnType<Component>;
  /** 默认 props */
  args?: Record<string, unknown>;
  /** Props 控制定义 */
  argTypes?: ArgType[];
}

/** 故事文件模块 */
export interface StoryModule {
  /** 组件元数据 */
  meta: StoryMeta;
  /** 导出的故事映射 */
  stories: Record<string, Story>;
}

/** 故事文件元数据 */
export interface StoryMeta {
  /** 组件标题（用于导航树） */
  title: string;
  /** 组件描述 */
  description?: string;
  /** 所属模块 */
  category?: string;
}

// ------------------------------------------------------------------
// 组件元数据
// ------------------------------------------------------------------

/** 组件信息 */
export interface ComponentInfo {
  /** 组件名 */
  name: string;
  /** 故事文件路径 */
  filePath: string;
  /** 所属模块 */
  category: string;
  /** 故事列表 */
  stories: string[];
  /** Props 元数据 */
  props?: ArgType[];
}

// ------------------------------------------------------------------
// 测试结果
// ------------------------------------------------------------------

/** 视觉测试结果 */
export interface VisualTestResult {
  /** 测试名称 */
  name: string;
  /** 是否通过 */
  passed: boolean;
  /** 差异百分比（0-100） */
  diffPercentage: number;
  /** 差异像素数 */
  diffPixels: number;
  /** 截图路径 */
  screenshotPath: string;
  /** 基线路径 */
  baselinePath: string;
  /** 差异图路径 */
  diffPath?: string;
  /** 错误信息 */
  error?: string;
}

/** 布局测试结果 */
export interface LayoutTestResult {
  /** 场景名称 */
  scenario: string;
  /** 视口尺寸 */
  viewport: { width: number; height: number };
  /** 是否通过 */
  passed: boolean;
  /** 差异信息 */
  diffReport?: string;
  /** 错误信息 */
  error?: string;
}

// ------------------------------------------------------------------
// 场景预览
// ------------------------------------------------------------------

/** 场景预览配置 */
export interface ScenePreview {
  /** 场景标识 */
  label: string;
  /** 预览 URL */
  url: string;
  /** 可用视口 */
  viewports?: Array<{ label: string; width: number; height: number }>;
}

// ------------------------------------------------------------------
// Flutter Widget 故事
// ------------------------------------------------------------------

/** Flutter widget 故事定义 */
export interface FlutterStory {
  name: string;
  /** Dart widget 类名，对应 widget_registry 中的 key */
  widget: string;
  /** 默认构造参数 */
  args?: Record<string, unknown>;
  /** Props 控制定义 */
  argTypes?: ArgType[];
}

/** Flutter widget 故事文件（.flutter.json） */
export interface FlutterStoryModule {
  meta: StoryMeta;
  stories: Record<string, FlutterStory>;
}

/** 锚点测试结果 */
export interface AnchorTestResult {
  /** 锚点名称 */
  name: string;
  /** 坐标区域 */
  region: { x: number; y: number; width: number; height: number };
  /** 是否通过 */
  passed: boolean;
  /** 差异百分比 */
  diffPercentage: number;
  /** 错误信息 */
  error?: string;
}
