import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, List, Plus, RotateCw, Search, Sparkles } from 'lucide-react';
import { StudyLevel, VocabWord } from '../../types';
import { ALL_VOCABULARY, formatVocabHeadword, VOCAB_BY_DIFFICULTY } from '../../data/banks';
import { useApp } from '../../context/AppContext';
import { isCardDue, isCardMastered, previewSm2Interval, Sm2Rating } from '../../utils/sm2';
import { AudioButton } from '../common/AudioButton';
import { stopSpeaking } from '../../utils/tts';

const LEVEL_FILTERS: ('ALL' | StudyLevel)[] = ['ALL', 'A0', 'A1', 'A2', 'B1', 'B2'];

export const FlashcardDeck: React.FC = () => {
  const { state, remainingNewCardsToday, reviewVocabCard } = useApp();
  const [level, setLevel] = useState<'ALL' | StudyLevel>('ALL');
  const [viewMode, setViewMode] = useState<'study' | 'list'>('study');
  const [flipped, setFlipped] = useState(false);
  const [search, setSearch] = useState('');
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [extraNewBonus, setExtraNewBonus] = useState(0);

  const levelWords = useMemo(
    () => (level === 'ALL' ? ALL_VOCABULARY : ALL_VOCABULARY.filter((w) => w.level === level)),
    [level]
  );

  const levelOrdered = useMemo(
    () =>
      level === 'ALL'
        ? VOCAB_BY_DIFFICULTY
        : VOCAB_BY_DIFFICULTY.filter((w) => w.level === level),
    [level]
  );

  // Due reviews (already seen cards whose dueAt <= now)
  const dueReviewQueue = useMemo(
    () =>
      levelOrdered
        .filter((w) => Boolean(state.sm2Cards[w.id]) && isCardDue(state.sm2Cards[w.id]))
        .sort((a, b) => (state.sm2Cards[a.id]?.dueAt || 0) - (state.sm2Cards[b.id]?.dueAt || 0)),
    [levelOrdered, state.sm2Cards]
  );

  const unseenInLevel = useMemo(
    () => levelOrdered.filter((w) => !state.sm2Cards[w.id]),
    [levelOrdered, state.sm2Cards]
  );

  const allowedNewToday = remainingNewCardsToday + extraNewBonus;
  const newQueue = useMemo(
    () => unseenInLevel.slice(0, allowedNewToday),
    [unseenInLevel, allowedNewToday]
  );

  // Study queue: old reviews first, then capped new words
  const studyQueue = useMemo(
    () => [...dueReviewQueue, ...newQueue],
    [dueReviewQueue, newQueue]
  );

  const masteredInLevel = useMemo(
    () => levelWords.filter((w) => isCardMastered(state.sm2Cards[w.id])).length,
    [levelWords, state.sm2Cards]
  );

  const currentWord: VocabWord | undefined = studyQueue[0];
  const isCurrentNew = currentWord ? !state.sm2Cards[currentWord.id] : false;

  useEffect(() => {
    setFlipped(false);
    stopSpeaking();
  }, [currentWord?.id, level, viewMode]);

  const handleRate = (rating: Sm2Rating) => {
    if (!currentWord) return;
    stopSpeaking();
    const wasNew = !state.sm2Cards[currentWord.id];
    reviewVocabCard(currentWord.id, rating);
    if (wasNew && extraNewBonus > 0 && remainingNewCardsToday === 0) {
      setExtraNewBonus((b) => Math.max(0, b - 1));
    }
    setSessionReviewed((c) => c + 1);
    setFlipped(false);
  };

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return levelWords.filter(
      (w) =>
        !q ||
        w.french.toLowerCase().includes(q) ||
        w.chinese.toLowerCase().includes(q) ||
        w.tip.toLowerCase().includes(q)
    );
  }, [levelWords, search]);

  const displayWord = currentWord ? formatVocabHeadword(currentWord) : '';

  return (
    <div className="space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {LEVEL_FILTERS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                level === lvl
                  ? 'bg-cobalt text-white'
                  : 'bg-card border border-border text-ink-muted hover:text-ink'
              }`}
            >
              {lvl === 'ALL' ? '全部' : lvl}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setViewMode((m) => (m === 'study' ? 'list' : 'study'))}
          className="inline-flex items-center gap-1.5 rounded-xl bg-surface hover:bg-cobalt-soft text-xs font-semibold text-ink px-3 py-1.5 border border-border cursor-pointer"
        >
          {viewMode === 'study' ? <List className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
          <span>{viewMode === 'study' ? `词表 (${levelWords.length})` : '返回刷卡'}</span>
        </button>
      </div>

      {/* Stats strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-card border border-border p-3 text-center">
          <div className="text-[11px] text-ink-muted">待复习</div>
          <div className="text-lg font-bold text-terracotta mt-0.5">{dueReviewQueue.length}</div>
        </div>
        <div className="rounded-2xl bg-card border border-border p-3 text-center">
          <div className="text-[11px] text-ink-muted">今日新词</div>
          <div className="text-lg font-bold text-cobalt mt-0.5">{newQueue.length}</div>
        </div>
        <div className="rounded-2xl bg-card border border-border p-3 text-center">
          <div className="text-[11px] text-ink-muted">已掌握</div>
          <div className="text-lg font-bold text-sage mt-0.5">
            {masteredInLevel}/{levelWords.length}
          </div>
        </div>
      </div>

      <div className="text-[11px] text-ink-muted flex items-center justify-between px-1">
        <span>
          每日新词上限：{state.newCardsPerDay} 词（今日已学 {state.todayActivity.newCardsIntroduced} 新词 · 累计刷 {sessionReviewed} 张）
        </span>
        <span>词库剩 {unseenInLevel.length} 未学</span>
      </div>

      {viewMode === 'study' ? (
        currentWord ? (
          <div className="space-y-4">
            {/* 3D Flip Card */}
            <div
              className="perspective-1000 w-full cursor-pointer select-none"
              onClick={() => setFlipped((f) => !f)}
            >
              <div
                className={`relative w-full min-h-[300px] md:min-h-[320px] transition-transform duration-500 preserve-3d ${
                  flipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front */}
                <div className="absolute inset-0 backface-hidden rounded-3xl bg-card border border-border shadow-sm p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cobalt-soft text-cobalt">
                        {currentWord.level}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface text-ink-muted">
                        {currentWord.pos}
                      </span>
                      {isCurrentNew && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-soft text-gold">
                          新词
                        </span>
                      )}
                    </div>
                    {currentWord.gender && (
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          currentWord.gender === 'm'
                            ? 'bg-cobalt-soft text-cobalt'
                            : 'bg-terracotta-soft text-terracotta'
                        }`}
                      >
                        {currentWord.gender === 'm' ? '阳性 m.' : '阴性 f.'}
                      </span>
                    )}
                  </div>

                  <div className="text-center py-6 space-y-2">
                    <div className="font-fr text-4xl md:text-5xl font-bold text-ink tracking-tight">
                      {displayWord}
                    </div>
                    <div className="text-sm font-mono text-ink-muted">{currentWord.ipa}</div>
                    <div className="pt-3 flex justify-center">
                      <AudioButton text={displayWord} showSlow variant="soft" size="md" />
                    </div>
                  </div>

                  <div className="text-center text-xs text-ink-muted">
                    点击卡片翻转查看释义与例句
                  </div>
                </div>

                {/* Back */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-card border-2 border-cobalt/25 shadow-sm p-6 flex flex-col justify-between overflow-y-auto">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-fr text-2xl font-bold text-cobalt">{displayWord}</div>
                      <div className="text-xs font-mono text-ink-muted">{currentWord.ipa}</div>
                    </div>
                    <AudioButton text={currentWord.exampleFr} label="读例句" size="sm" />
                  </div>

                  <div className="space-y-3 my-4">
                    <div className="text-2xl font-bold text-ink">{currentWord.chinese}</div>

                    <div className="rounded-xl bg-paper border border-border p-3.5">
                      <div className="font-fr text-[15px] font-semibold text-ink">
                        {currentWord.exampleFr}
                      </div>
                      <div className="text-xs text-ink-muted mt-1">{currentWord.exampleZh}</div>
                    </div>

                    <div className="rounded-xl bg-terracotta-soft/80 border border-terracotta/20 px-3.5 py-2.5 text-xs text-ink leading-relaxed">
                      <span className="font-bold text-terracotta mr-1">记忆提示：</span>
                      {currentWord.tip}
                    </div>
                  </div>

                  <div className="text-center text-[11px] text-ink-muted">
                    根据记忆牢固度在下方打分（SM-2 自动安排下次复习）
                  </div>
                </div>
              </div>
            </div>

            {/* Rating Buttons */}
            {flipped ? (
              <div className="grid grid-cols-4 gap-2 animate-fade-up">
                {(
                  [
                    { rating: 1 as const, label: '忘记', cls: 'bg-terracotta-soft border-terracotta/30 text-terracotta hover:bg-terracotta hover:text-white' },
                    { rating: 2 as const, label: '困难', cls: 'bg-gold-soft border-gold/30 text-gold hover:bg-gold hover:text-white' },
                    { rating: 3 as const, label: '良好', cls: 'bg-cobalt-soft border-cobalt/30 text-cobalt hover:bg-cobalt hover:text-white' },
                    { rating: 4 as const, label: '轻松', cls: 'bg-sage-soft border-sage/30 text-sage hover:bg-sage hover:text-white' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.rating}
                    type="button"
                    onClick={() => handleRate(btn.rating)}
                    className={`rounded-2xl border py-3 px-1 text-center transition-colors cursor-pointer ${btn.cls}`}
                  >
                    <div className="text-sm font-bold">{btn.label}</div>
                    <div className="text-[11px] opacity-85 mt-0.5">
                      {previewSm2Interval(state.sm2Cards[currentWord.id], currentWord.id, btn.rating)}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="w-full py-3.5 rounded-2xl bg-cobalt text-white text-sm font-semibold hover:bg-cobalt-dark shadow-sm cursor-pointer"
              >
                显示答案与例句
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-3xl bg-card border border-border p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-sage-soft text-sage mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-ink">今日词卡任务已完成！</h3>
            <p className="text-xs text-ink-muted max-w-sm mx-auto leading-relaxed">
              {unseenInLevel.length > 0
                ? `你已完成今日配额（${state.newCardsPerDay} 新词/天），还剩 ${unseenInLevel.length} 个未学词汇。如果想继续挑战，可以随时加练！`
                : '当前级别的全部词汇都已开始记忆，SM-2 算法会在最佳时机安排复习。'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              {unseenInLevel.length > 0 && (
                <button
                  type="button"
                  onClick={() => setExtraNewBonus((b) => b + 5)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cobalt text-white px-4 py-2.5 text-xs font-semibold hover:bg-cobalt-dark cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  加练 5 个新词
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cobalt-soft text-cobalt px-4 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                浏览全部词表
              </button>
            </div>
          </div>
        )
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索法语词、中文释义或记忆提示…"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-card border border-border text-sm focus:outline-none focus:border-cobalt"
            />
          </div>

          <div className="rounded-2xl bg-card border border-border divide-y divide-border/70 overflow-hidden">
            {filteredList.map((word) => {
              const mastered = isCardMastered(state.sm2Cards[word.id]);
              const seen = Boolean(state.sm2Cards[word.id]);
              const fullFr = formatVocabHeadword(word);
              return (
                <div
                  key={word.id}
                  className="px-4 py-3.5 flex items-start justify-between gap-3 hover:bg-paper/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="font-fr text-base font-bold text-ink">{fullFr}</span>
                      <span className="text-[11px] font-mono text-ink-muted">{word.ipa}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-surface text-ink-muted">
                        {word.level}
                      </span>
                      {word.gender && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            word.gender === 'm'
                              ? 'bg-cobalt-soft text-cobalt'
                              : 'bg-terracotta-soft text-terracotta'
                          }`}
                        >
                          {word.gender === 'm' ? '阳' : '阴'}
                        </span>
                      )}
                      {mastered ? (
                        <span className="text-[10px] font-semibold text-sage">✓ 已掌握</span>
                      ) : seen ? (
                        <span className="text-[10px] font-medium text-cobalt">学习中</span>
                      ) : null}
                    </div>
                    <div className="text-sm text-ink mt-0.5">{word.chinese}</div>
                    <div className="text-xs text-ink-muted mt-0.5">{word.tip}</div>
                  </div>
                  <AudioButton text={fullFr} size="sm" />
                </div>
              );
            })}
            {filteredList.length === 0 && (
              <div className="p-8 text-center text-sm text-ink-muted">未找到匹配的词汇</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
