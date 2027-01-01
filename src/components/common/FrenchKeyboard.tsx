import React from 'react';

const FRENCH_CHARS = ['é', 'è', 'ê', 'ë', 'à', 'ù', 'î', 'ï', 'ô', 'û', 'ç', 'œ', '’'];

interface FrenchKeyboardProps {
  onInsert: (char: string) => void;
  className?: string;
}

export const FrenchKeyboard: React.FC<FrenchKeyboardProps> = ({ onInsert, className = '' }) => {
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`} role="group" aria-label="法语变音符号快捷输入">
      {FRENCH_CHARS.map((ch) => (
        <button
          key={ch}
          type="button"
          onClick={() => onInsert(ch)}
          className="font-fr min-w-[34px] h-8 px-2 rounded-lg bg-surface hover:bg-cobalt-soft hover:text-cobalt border border-border text-sm font-medium text-ink transition-colors active:scale-95 cursor-pointer"
        >
          {ch}
        </button>
      ))}
    </div>
  );
};
