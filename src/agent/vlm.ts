/**
 * VLM (Vision Language Model) 调用封装
 *
 * 支持多提供商：OpenAI (gpt-4o)、Anthropic (claude-3)
 * 通过环境变量配置密钥和模型。
 */

export interface VlmCheckRequest {
  /** Base64 编码的 PNG 截图 */
  imageBase64: string;
  /** 自然语言描述布局期望 */
  description: string;
}

export interface VlmCheckResult {
  /** 是否通过 */
  passed: boolean;
  /** VLM 的推理过程 */
  reasoning: string;
  /** 发现的问题列表 */
  issues: string[];
  /** 使用的模型 */
  model?: string | undefined;
}

interface VlmProvider {
  name: string;
  check(req: VlmCheckRequest): Promise<VlmCheckResult>;
}

// ------------------------------------------------------------------
// OpenAI Provider
// ------------------------------------------------------------------

const openaiProvider: VlmProvider = {
  name: 'openai',
  async check(req: VlmCheckRequest): Promise<VlmCheckResult> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY 环境变量未设置');
    }

    const model = process.env.UI_TOOLKIT_VLM_MODEL || 'gpt-4o';

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content:
              '你是 UI 布局验证专家。分析用户提供的截图，判断其是否符合用户的自然语言描述期望。' +
              '你必须以 JSON 格式回复，不要包含 markdown 代码块，只返回纯 JSON 对象。' +
              'JSON 格式：{ "passed": boolean, "reasoning": string, "issues": string[] }',
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `请检查以下 UI 截图是否符合期望：${req.description}`,
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/png;base64,${req.imageBase64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 1500,
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const err = (await response.json().catch(() => ({}))) as any;
      throw new Error(`OpenAI API 错误: ${err.error?.message || response.statusText}`);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
      model: string;
    };

    const raw = data.choices[0]?.message?.content || '{}';
    return parseVlmJson(raw, data.model);
  },
};

// ------------------------------------------------------------------
// Anthropic Provider
// ------------------------------------------------------------------

const anthropicProvider: VlmProvider = {
  name: 'anthropic',
  async check(req: VlmCheckRequest): Promise<VlmCheckResult> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY 环境变量未设置');
    }

    const model = process.env.UI_TOOLKIT_VLM_MODEL || 'claude-3-opus-20240229';

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1500,
        temperature: 0.2,
        system:
          '你是 UI 布局验证专家。分析用户提供的截图，判断其是否符合用户的自然语言描述期望。' +
          '你必须以 JSON 格式回复，不要包含 markdown 代码块，只返回纯 JSON 对象。' +
          'JSON 格式：{ "passed": boolean, "reasoning": string, "issues": string[] }',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: 'image/png',
                  data: req.imageBase64,
                },
              },
              {
                type: 'text',
                text: `请检查以下 UI 截图是否符合期望：${req.description}`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      const err = (await response.json().catch(() => ({}))) as any;
      throw new Error(`Anthropic API 错误: ${err.error?.message || response.statusText}`);
    }

    const data = (await response.json()) as {
      content: Array<{ text: string }>;
      model: string;
    };

    const raw = data.content[0]?.text || '{}';
    return parseVlmJson(raw, data.model);
  },
};

// ------------------------------------------------------------------
// 解析 VLM 返回的 JSON
// ------------------------------------------------------------------

function parseVlmJson(raw: string, model: string | undefined): VlmCheckResult {
  // 清理可能的 markdown 代码块
  const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*$/g, '').trim();

  try {
    const parsed = JSON.parse(cleaned) as Partial<VlmCheckResult>;
    return {
      passed: Boolean(parsed.passed),
      reasoning: String(parsed.reasoning || '无详细说明'),
      issues: Array.isArray(parsed.issues) ? parsed.issues.map(String) : [],
      model,
    };
  } catch {
    // 如果解析失败，把原始文本作为 reasoning
    return {
      passed: false,
      reasoning: `VLM 返回非 JSON 格式: ${raw.slice(0, 500)}`,
      issues: ['VLM 响应格式异常'],
      model,
    };
  }
}

// ------------------------------------------------------------------
// 路由到对应 Provider
// ------------------------------------------------------------------

const PROVIDERS: Record<string, VlmProvider> = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
};

export async function checkLayoutWithVlm(req: VlmCheckRequest): Promise<VlmCheckResult> {
  const providerName = process.env.UI_TOOLKIT_VLM_PROVIDER || 'openai';
  const provider = PROVIDERS[providerName];

  if (!provider) {
    const available = Object.keys(PROVIDERS).join(', ');
    throw new Error(
      `未知的 VLM 提供商: ${providerName}。可用选项: ${available}。请通过 UI_TOOLKIT_VLM_PROVIDER 环境变量设置。`
    );
  }

  return provider.check(req);
}
