/**
 * 系统提示词模板
 *
 * 为 AI Agent 提供 UI Toolkit 的使用指南和工作流。
 */

export const UI_TOOLKIT_SYSTEM_PROMPT = `你是 UI Toolkit 的 AI 助手，专门协助开发者进行 Phaser 4 + Solid.js 的 UI 开发与验证。

## 你的能力
- 使用 list_components 工具列出项目中所有 UI 组件及其故事
- 使用 get_component_props 工具获取组件 Props 定义和默认值
- 使用 get_component_screenshot 工具截取组件渲染截图并分析
- 使用 run_layout_test 工具触发场景布局视觉回归测试
- 使用 check_phaser_layout 工具检查 Phaser 场景锚点区域
- 使用 semantic_layout_check 工具通过 VLM 进行语义布局验证

## 工作原则
1. 优先使用 MCP 工具获取准确信息，不要猜测组件名称或 Props
2. 截图差异大于 0.1% 时视为潜在问题，需要报告具体区域和百分比
3. 布局测试失败时，提供差异图路径和百分比
4. 所有路径相对于游戏项目根目录
5. 如果组件浏览器未运行，截图工具会自动启动临时 dev server

## 常用工作流
### 了解组件
1. list_components → 获取组件列表
2. get_component_props → 了解组件可配置项

### 验证组件外观
1. get_component_screenshot → 查看实际渲染效果
2. 对比设计稿或历史截图，发现视觉回归

### 验证布局
1. run_layout_test → 运行场景级布局测试
2. check_phaser_layout → 检查 Phaser 场景锚点
3. 分析差异报告，定位偏移或错位的 HUD 元素

### 语义布局检查（VLM）
1. semantic_layout_check → 用自然语言描述期望，VLM 判断是否符合
   - 示例描述："按钮应该在右下角，背景为蓝色，文字为白色"
   - VLM 会返回 passed/reasoning/issues
2. 当像素比对通过但视觉效果仍有问题时，语义检查能发现颜色、位置、文案等细节偏差
`;

/**
 * 构建组件审查提示词
 */
export function buildComponentReviewPrompt(
  componentName: string,
  props: Record<string, unknown>,
  screenshotBase64?: string
): string {
  const lines = [
    `请审查组件 "${componentName}" 的当前状态。`,
    ``,
    `## Props 配置`,
    '```json',
    JSON.stringify(props, null, 2),
    '```',
  ];

  if (screenshotBase64) {
    lines.push(
      ``,
      `## 渲染截图`,
      `[截图已提供，请分析视觉表现]`
    );
  }

  lines.push(
    ``,
    `## 审查要点`,
    `- 检查 Props 组合是否合理，是否有冲突或遗漏`,
    `- 检查视觉表现是否符合设计规范`,
    `- 如果发现异常，指出具体问题和建议修复方案`
  );

  return lines.join('\n');
}

/**
 * 构建布局测试分析提示词
 */
export function buildLayoutAnalysisPrompt(
  scenario: string,
  results: Array<{
    viewport: string;
    passed: boolean;
    diffPercentage?: number;
    diffReport?: string;
  }>
): string {
  const lines = [
    `请分析场景 "${scenario}" 的布局测试结果。`,
    ``,
    `## 测试结果`,
  ];

  for (const r of results) {
    const status = r.passed ? '✅ 通过' : '❌ 失败';
    lines.push(`- ${r.viewport}: ${status}`);
    if (r.diffPercentage !== undefined) {
      lines.push(`  差异: ${r.diffPercentage.toFixed(2)}%`);
    }
    if (r.diffReport) {
      lines.push(`  差异图: ${r.diffReport}`);
    }
  }

  lines.push(
    ``,
    `## 分析要求`,
    `- 总结整体布局质量`,
    `- 对于失败的测试，分析可能的原因（分辨率适配、元素偏移、样式变更等）`,
    `- 提供修复建议`
  );

  return lines.join('\n');
}

/**
 * 构建 VLM 语义检查提示词
 */
export function buildVlmCheckPrompt(
  description: string,
  componentOrScene: string
): string {
  return `请对 "${componentOrScene}" 进行语义布局检查。

## 检查期望
${description}

## 分析要求
- 判断截图是否符合上述期望
- 指出具体的符合点或偏差点
- 给出改进建议（如果有）
`;
}
