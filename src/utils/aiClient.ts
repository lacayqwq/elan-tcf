import { AiSettings } from '../types';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export const AI_PRESETS: Record<
  Exclude<AiSettings['provider'], 'custom'>,
  { label: string; baseUrl: string; model: string }
> = {
  deepseek: {
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  openai: {
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'google/gemini-2.0-flash-001',
  },
};

function buildEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  return `${trimmed}/chat/completions`;
}

export function isAiReady(settings: AiSettings): boolean {
  return Boolean(settings.enabled && settings.apiKey.trim() && settings.baseUrl.trim() && settings.model.trim());
}

export async function callAiChat(
  messages: ChatMessage[],
  settings: AiSettings
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (!settings.apiKey.trim()) {
    return { ok: false, error: '尚未填写 API Key，请先在「我的 → AI 导师设置」中配置。' };
  }
  const endpoint = buildEndpoint(settings.baseUrl || 'https://api.deepseek.com/v1');

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim() || 'deepseek-chat',
        messages,
        temperature: 0.4,
        max_tokens: 900,
      }),
    });

    if (!res.ok) {
      let detail = '';
      try {
        const errJson = await res.json();
        detail = errJson?.error?.message || errJson?.message || '';
      } catch {
        // ignore
      }
      return {
        ok: false,
        error: `请求失败 (HTTP ${res.status})${detail ? `：${detail}` : '，请检查 API Key、模型名或 Base URL。'}`,
      };
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      return { ok: false, error: 'AI 接口返回为空，请检查模型配置。' };
    }
    return { ok: true, text: content.trim() };
  } catch {
    return {
      ok: false,
      error: '网络请求失败（可能受浏览器 CORS 限制或网络未连接），请确认接口支持浏览器直连。',
    };
  }
}

export async function explainWithAi(
  context: {
    prompt: string;
    displayFr?: string;
    userAnswer?: string;
    correctAnswer: string;
    explanation?: string;
    section?: string;
  },
  settings: AiSettings
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const systemPrompt =
    '你是一位耐心的法语 TCF TP B2 私人导师，面向默认零基础起步的中文学习者。请用清晰简洁的中文拆解：1) 为什么正确答案是对的；2) 易错点或陷阱；3) 补充 1 个实用例句（附中文翻译）。避免冗长废话，总字数控制在 220 字以内。';

  const userPrompt = [
    context.section ? `题型：${context.section}` : '',
    `题目：${context.prompt}`,
    context.displayFr ? `法语材料：${context.displayFr}` : '',
    context.userAnswer ? `我的作答：${context.userAnswer}` : '',
    `正确答案：${context.correctAnswer}`,
    context.explanation ? `基础解析：${context.explanation}` : '',
    '请帮我进一步用零基础易懂的方式讲透这道题。',
  ]
    .filter(Boolean)
    .join('\n');

  return callAiChat(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    settings
  );
}
