import { useState, useEffect, useMemo } from 'preact/hooks';
import { ChoreographyEngine, Move } from './services/engine';
import { State } from './domain/models';
import { Header } from './components/Header';
import { ManualChoreographer } from './components/ManualChoreographer';
import { MetricsCard } from './components/MetricsCard';
import { SequenceVerifier } from './components/SequenceVerifier';
import { AutoGenerator } from './components/AutoGenerator';
import { PathSearcher } from './components/PathSearcher';

interface StepItem {
  state: string;
  move: Move | null;
}

type MobileTab = 'editor' | 'analysis' | 'tools';

const STORAGE_KEY = 'fsm_skating_path';

const TABS: Array<{ id: MobileTab; icon: string; label: string }> = [
  { id: 'editor', icon: 'fa-compass', label: '编排' },
  { id: 'analysis', icon: 'fa-chart-line', label: '分析' },
  { id: 'tools', icon: 'fa-wand-magic-sparkles', label: '工具' },
];

export function App() {
  const engine = useMemo(() => new ChoreographyEngine(), []);
  const [mobileTab, setMobileTab] = useState<MobileTab>('editor');

  const [path, setPath] = useState<StepItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.error('Failed to restore path:', e);
      }
    }
    return [{ state: 'LFO', move: null }];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(path));
    } catch (e) {
      console.error('Failed to save path:', e);
    }
  }, [path]);

  const handleSelectStartState = (stateStr: string) => {
    setPath([{ state: stateStr, move: null }]);
  };

  const handleChooseNextMove = (nextState: State, move: Move) => {
    setPath((prev) => {
      const copy = [...prev];
      copy[copy.length - 1].move = move;
      copy.push({ state: nextState.toString(), move: null });
      return copy;
    });
  };

  const handleUndoMove = () => {
    setPath((prev) => {
      if (prev.length <= 1) return prev;
      const copy = prev.slice(0, -1);
      copy[copy.length - 1].move = null;
      return copy;
    });
  };

  const handleReset = () => {
    const start = path[0]?.state || 'LFO';
    setPath([{ state: start, move: null }]);
  };

  const isMobileVisible = (tab: MobileTab) =>
    mobileTab === tab ? '' : 'hidden lg:block';

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-8 safe-page-bottom lg:pb-10">
        <Header />

        <main className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* 编排：画布 + 当前状态 + 推荐分支 */}
          <section className={`lg:col-span-8 ${isMobileVisible('editor')}`}>
            <ManualChoreographer
              engine={engine}
              path={path}
              onSelectStartState={handleSelectStartState}
              onChooseNextMove={handleChooseNextMove}
              onUndoMove={handleUndoMove}
              onReset={handleReset}
              onImportPath={setPath}
            />
          </section>

          {/* 右侧栏：分析 + 工具 */}
          <div className="flex flex-col gap-6 lg:col-span-4 lg:gap-8">
            <section className={isMobileVisible('analysis')}>
              <MetricsCard path={path} />
            </section>

            <div
              className={`flex flex-col gap-6 lg:gap-8 ${
                mobileTab === 'tools' ? '' : 'hidden lg:flex'
              }`}
            >
              <SequenceVerifier engine={engine} onLoadPath={setPath} />
              <AutoGenerator engine={engine} onGeneratePath={setPath} />
              <PathSearcher engine={engine} onLoadPath={setPath} />
            </div>
          </div>
        </main>
      </div>

      {/* 移动端底部导航：分段切换，避免整页无限滚动 */}
      <nav
        aria-label="主视图切换"
        className="safe-tabbar fixed inset-x-0 bottom-0 z-50 border-t border-l1 bg-surface/95 backdrop-blur lg:hidden"
      >
        <div className="flex">
          {TABS.map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-foot-left' : 'text-faint'
                }`}
              >
                <i className={`fa-solid ${tab.icon} text-base`} aria-hidden="true"></i>
                <span className="text-[10px] font-semibold tracking-wide">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
