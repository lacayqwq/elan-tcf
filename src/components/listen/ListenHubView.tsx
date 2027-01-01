import React, { useState } from 'react';
import { NumberDateDrill } from './NumberDateDrill';
import { DictationDrill } from './DictationDrill';
import { ShadowingDrill } from './ShadowingDrill';
import { useApp } from '../../context/AppContext';

type ListenTab = 'numbers' | 'dictation' | 'shadowing';

export const ListenHubView: React.FC = () => {
  const { state } = useApp();
  const [tab, setTab] = useState<ListenTab>('numbers');

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-ink">CO 听力特训营</h1>
        <p className="text-sm text-ink-muted mt-0.5">
          专攻 TCF 听力高频失分点 · 今日已听练 {state.todayActivity.listeningDone} 次
        </p>
      </div>

      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-surface p-1.5 border border-border">
        {[
          { id: 'numbers' as const, label: '数字日期', sub: '时间/价格/电话' },
          { id: 'dictation' as const, label: 'CO 精听听写', sub: '逐词比对纠错' },
          { id: 'shadowing' as const, label: '影子跟读', sub: '循环/跟读识别' },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl py-2.5 px-2 text-center transition-all cursor-pointer ${
                active
                  ? 'bg-card text-cobalt shadow-xs font-bold'
                  : 'text-ink-muted hover:text-ink font-medium'
              }`}
            >
              <div className="text-sm">{item.label}</div>
              <div className="text-[10px] opacity-75 hidden sm:block">{item.sub}</div>
            </button>
          );
        })}
      </div>

      {tab === 'numbers' && <NumberDateDrill />}
      {tab === 'dictation' && <DictationDrill />}
      {tab === 'shadowing' && <ShadowingDrill />}
    </div>
  );
};
