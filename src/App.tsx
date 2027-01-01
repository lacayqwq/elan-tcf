import React, { Suspense, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ExamAttempt, Lesson, MainTab } from './types';
import { AppShell } from './components/layout/AppShell';
import { LearnView } from './components/learn/LearnView';
import { ModuleErrorBoundary } from './components/common/ModuleErrorBoundary';
import { lazyWithRetry } from './utils/lazyWithRetry';
import type { ActiveExamConfig } from './components/exam/ExamHubView';

const LessonRunner = lazyWithRetry(() =>
  import('./components/learn/LessonRunner').then((m) => ({ default: m.LessonRunner }))
);
const PhonicsLabModal = lazyWithRetry(() =>
  import('./components/learn/PhonicsLabModal').then((m) => ({ default: m.PhonicsLabModal }))
);
const VocabVerbsView = lazyWithRetry(() =>
  import('./components/vocab/VocabVerbsView').then((m) => ({ default: m.VocabVerbsView }))
);
const ListenHubView = lazyWithRetry(() =>
  import('./components/listen/ListenHubView').then((m) => ({ default: m.ListenHubView }))
);
const ExamHubView = lazyWithRetry(() =>
  import('./components/exam/ExamHubView').then((m) => ({ default: m.ExamHubView }))
);
const ExamRunner = lazyWithRetry(() =>
  import('./components/exam/ExamRunner').then((m) => ({ default: m.ExamRunner }))
);
const ExamReport = lazyWithRetry(() =>
  import('./components/exam/ExamReport').then((m) => ({ default: m.ExamReport }))
);
const MistakeBook = lazyWithRetry(() =>
  import('./components/exam/MistakeBook').then((m) => ({ default: m.MistakeBook }))
);
const ProfileView = lazyWithRetry(() =>
  import('./components/profile/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const AiTutorModal = lazyWithRetry(() =>
  import('./components/common/AiTutorModal').then((m) => ({ default: m.AiTutorModal }))
);
const OnboardingModal = lazyWithRetry(() =>
  import('./components/common/OnboardingModal').then((m) => ({ default: m.OnboardingModal }))
);

const ViewFallback: React.FC = () => (
  <div className="py-16 flex flex-col items-center justify-center gap-3 text-ink-muted">
    <div className="w-7 h-7 rounded-full border-2 border-cobalt/30 border-t-cobalt animate-spin" />
    <span className="text-xs font-medium">正在加载模块…</span>
  </div>
);

const AppInner: React.FC = () => {
  const { state, saveExamAttempt } = useApp();
  const [activeTab, setActiveTab] = useState<MainTab>('learn');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [phonicsOpen, setPhonicsOpen] = useState(false);
  const [aiTutorOpen, setAiTutorOpen] = useState(false);

  // Exam sub-views
  const [activeExam, setActiveExam] = useState<ActiveExamConfig | null>(null);
  const [viewingReport, setViewingReport] = useState<ExamAttempt | null>(null);
  const [showMistakeBook, setShowMistakeBook] = useState(false);

  const openSettings = () => {
    setActiveLesson(null);
    setActiveExam(null);
    setViewingReport(null);
    setShowMistakeBook(false);
    setActiveTab('profile');
  };

  // Fullscreen Lesson Runner
  if (activeLesson) {
    return (
      <ModuleErrorBoundary
        resetKey={activeLesson.id}
        moduleName="阶梯课程"
        onBack={() => setActiveLesson(null)}
      >
        <Suspense fallback={<ViewFallback />}>
          <LessonRunner
            lesson={activeLesson}
            onExit={() => setActiveLesson(null)}
            onOpenSettings={openSettings}
          />
          {aiTutorOpen && (
            <AiTutorModal
              open={aiTutorOpen}
              onClose={() => setAiTutorOpen(false)}
              onOpenSettings={openSettings}
            />
          )}
        </Suspense>
      </ModuleErrorBoundary>
    );
  }

  // Fullscreen Exam Runner
  if (activeExam) {
    return (
      <ModuleErrorBoundary
        resetKey={activeExam.title}
        moduleName="TCF 模考"
        onBack={() => setActiveExam(null)}
      >
        <Suspense fallback={<ViewFallback />}>
          <ExamRunner
            title={activeExam.title}
            mode={activeExam.mode}
            questions={activeExam.questions}
            timeLimitSec={activeExam.timeLimitSec}
            onFinish={(attempt) => {
              saveExamAttempt(attempt);
              setActiveExam(null);
              setViewingReport(attempt);
              setActiveTab('exam');
            }}
            onExit={() => setActiveExam(null)}
            onOpenSettings={openSettings}
          />
        </Suspense>
      </ModuleErrorBoundary>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'exam') {
            setViewingReport(null);
            setShowMistakeBook(false);
          }
        }}
        onOpenAiTutor={() => setAiTutorOpen(true)}
      >
        <ModuleErrorBoundary
          resetKey={`${activeTab}:${viewingReport?.id ?? ''}:${showMistakeBook ? '1' : '0'}`}
          moduleName={activeTab === 'exam' ? 'TCF 模考' : '学习模块'}
        >
          <Suspense fallback={<ViewFallback />}>
            {activeTab === 'learn' && (
              <LearnView
                onStartLesson={(lesson) => setActiveLesson(lesson)}
                onOpenPhonics={() => setPhonicsOpen(true)}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'vocab' && <VocabVerbsView />}

            {activeTab === 'listen' && <ListenHubView />}

            {activeTab === 'exam' &&
              (viewingReport ? (
                <ExamReport
                  attempt={viewingReport}
                  onBack={() => setViewingReport(null)}
                  onOpenSettings={openSettings}
                />
              ) : showMistakeBook ? (
                <MistakeBook
                  onBack={() => setShowMistakeBook(false)}
                  onOpenSettings={openSettings}
                />
              ) : (
                <ExamHubView
                  onStartExam={(cfg) => setActiveExam(cfg)}
                  onViewReport={(attempt) => setViewingReport(attempt)}
                  onOpenMistakes={() => setShowMistakeBook(true)}
                />
              ))}

            {activeTab === 'profile' && <ProfileView />}
          </Suspense>
        </ModuleErrorBoundary>
      </AppShell>

      <ModuleErrorBoundary
        resetKey={`${phonicsOpen ? '1' : '0'}:${aiTutorOpen ? '1' : '0'}:${!state.onboarded ? '1' : '0'}`}
        moduleName="弹窗组件"
        onBack={() => {
          setPhonicsOpen(false);
          setAiTutorOpen(false);
        }}
      >
        <Suspense fallback={null}>
          {phonicsOpen && (
            <PhonicsLabModal open={phonicsOpen} onClose={() => setPhonicsOpen(false)} />
          )}
          {aiTutorOpen && (
            <AiTutorModal
              open={aiTutorOpen}
              onClose={() => setAiTutorOpen(false)}
              onOpenSettings={openSettings}
            />
          )}
          {!state.onboarded && <OnboardingModal />}
        </Suspense>
      </ModuleErrorBoundary>
    </>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
