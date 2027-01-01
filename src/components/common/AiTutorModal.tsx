import React, { useState } from 'react';
import { Loader2, Send, Settings, Sparkles, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { callAiChat, ChatMessage, isAiReady } from '../../utils/aiClient';

interface AiTutorModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

const STARTER_PROMPTS = [
  '零基础怎么发好法语小舌音 r 和区分 u / ou？',
  '帮我用一句话记住 TCF 常考的名词阴阳性规律',
  '复合过去时什么时候用 être 做助动词？',
  '给我出 1 道 TCF B2 虚拟式选择题并带解析',
];

export const AiTutorModal: React.FC<AiTutorModalProps> = ({ open, onClose, onOpenSettings }) => {
  const { state, estimatedCefr } = useApp();
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([
    {
      role: 'assistant',
      content:
        'Bonjour！我是你的 Élan AI 法语导师。无论你是 A0 零基础问拼读、阴阳性，还是冲刺 TCF TP B2 问虚拟式和听力技巧，都可以直接问我。',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const ready = isAiReady(state.ai);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput('');
    setError(null);
    const nextHistory = [...messages, { role: 'user' as const, content: trimmed }];
    setMessages(nextHistory);

    if (!ready) {
      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content:
            '目前还没有启用 AI 接口（可选功能）。你可以点击下方「前往 AI 设置」填写 DeepSeek / OpenAI / OpenRouter 等兼容 API Key 后，我就能实时为你答疑、出题和拆解句子。',
        },
      ]);
      return;
    }

    setLoading(true);
    const payload: ChatMessage[] = [
      {
        role: 'system',
        content: `你是 Élan TCF 应用内置的法语私人导师，面向默认零基础起步、目标 TCF TP B2（听力/语言结构/阅读 400-499 分）的中文学习者。当前学习者估计水平为 ${estimatedCefr}。请用结构清晰、温和鼓励、适合零基础的中文回答，法语例句务必附带中文翻译和关键提示。`,
      },
      ...nextHistory.slice(-10),
    ];

    const res = await callAiChat(payload, state.ai);
    setLoading(false);
    if (res.ok) {
      setMessages([...nextHistory, { role: 'assistant', content: res.text }]);
    } else {
      setError(res.error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-ink/45 backdrop-blur-[2px] p-0 md:p-4">
      <div className="w-full md:max-w-lg h-[86vh] md:h-[640px] bg-paper rounded-t-3xl md:rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden animate-fade-up">
        <div className="flex items-center justify-between px-5 py-4 bg-card border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cobalt text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink">AI 法语导师</h3>
              <p className="text-[11px] text-ink-muted">
                {ready ? `已连接 · ${state.ai.model}` : '未配置 API Key（可选增强）'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setMessages([
                  {
                    role: 'assistant',
                    content: '对话已清空，有什么法语或 TCF 问题随时问我！',
                  },
                ])
              }
              className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
              title="清空对话"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface cursor-pointer"
              title="关闭"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-cobalt text-white rounded-br-md'
                    : 'bg-card text-ink border border-border rounded-bl-md shadow-xs'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-2.5 text-sm text-ink-muted flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-cobalt" />
                <span>导师正在思考…</span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-terracotta-soft border border-terracotta/25 px-3.5 py-2.5 text-xs text-terracotta">
              {error}
            </div>
          )}

          {!ready && (
            <div className="rounded-2xl bg-gold-soft border border-gold/30 p-3.5 flex items-center justify-between gap-3">
              <div className="text-xs text-ink leading-relaxed">
                填上任意 OpenAI 兼容 API Key（仅保存在你的浏览器本地），即可开启实时答疑与错题精讲。
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-ink text-white px-3 py-2 text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                去配置
              </button>
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-border/70 bg-paper flex gap-1.5 overflow-x-auto no-scrollbar">
          {STARTER_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="shrink-0 text-[11px] rounded-full bg-surface hover:bg-cobalt-soft hover:text-cobalt border border-border px-3 py-1.5 text-ink-muted transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 pb-safe bg-card border-t border-border flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入法语语法、发音或 TCF 备考问题…"
            className="flex-1 h-10 px-3.5 rounded-xl bg-paper border border-border text-sm focus:outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt/15"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="h-10 w-10 rounded-xl bg-cobalt text-white flex items-center justify-center hover:bg-cobalt-dark disabled:opacity-40 cursor-pointer shrink-0"
            aria-label="发送"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
