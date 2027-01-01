import React, { useState } from 'react';
import { FlashcardDeck } from './FlashcardDeck';
import { GenderDrill } from './GenderDrill';
import { VerbTrainer } from './VerbTrainer';
import { useApp } from '../../context/AppContext';

type VocabSubTab = 'cards' | 'gender' | 'verbs';

export const VocabVerbsView: React.FC = () => {
  const { dueVocabCount, masteredVocabCount } = useApp();
  const [tab, setTab] = useState<VocabSubTab>('cards');

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-ink">词汇、阴阳性与动词变位</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            SM-2 科学间隔复习 · 已掌握 {masteredVocabCount} 词 · 待复习 {dueVocabCount} 词
          </p>
        </div>
      </div>

      {/* Segmented Control */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-surface p-1.5 border border-border">
        {[
          { id: 'cards' as const, label: '智能词卡', sub: 'SM-2' },
          { id: 'gender' as const, label: '阴阳性', sub: 'le / la' },
          { id: 'verbs' as const, label: '动词变位', sub: '24动词' },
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
              <div className="text-[10px] opacity-75">{item.sub}</div>
            </button>
          );
        })}
      </div>

      {tab === 'cards' && <FlashcardDeck />}
      {tab === 'gender' && <GenderDrill />}
      {tab === 'verbs' && <VerbTrainer />}
    </div>
  );
};
