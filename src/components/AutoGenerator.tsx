import { useState } from 'preact/hooks';
import { ChoreographyEngine, Move } from '../services/engine';

interface StepItem {
  state: string;
  move: Move | null;
}

interface Props {
  engine: ChoreographyEngine;
  onGeneratePath: (path: StepItem[]) => void;
}

export function AutoGenerator({ engine, onGeneratePath }: Props) {
  const [steps, setSteps] = useState(6);
  const [maxDiff, setMaxDiff] = useState(3);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = () => {
    const res = engine.generateSequence(steps, maxDiff);
    if (!res) {
      setError('在设定的难度限制下未能规划出路线，请放宽难度或步数。');
      return;
    }
    setError(null);
    const path: StepItem[] = res.map(([s, m]) => ({
      state: s.toString(),
      move: m,
    }));
    onGeneratePath(path);
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center text-sm font-semibold text-move">
        <i
          className="fa-solid fa-wand-magic-sparkles mr-2"
          aria-hidden="true"
        ></i>
        智能轨迹自动生成器
      </h2>
      <p className="text-[11px] text-muted">
        基于滑行演化逻辑，自动规划不进入死胡同的滑跑方案。
      </p>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">规划总动作步数</span>
          <input
            type="number"
            value={steps}
            onInput={(e) =>
              setSteps(parseInt((e.target as HTMLInputElement).value) || 1)
            }
            className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-3 text-sm text-ink-2 outline-none focus:border-move"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">最大动作难度</span>
          <input
            type="number"
            value={maxDiff}
            max={5}
            min={1}
            onInput={(e) =>
              setMaxDiff(parseInt((e.target as HTMLInputElement).value) || 1)
            }
            className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-3 text-sm text-ink-2 outline-none focus:border-move"
          />
        </label>
      </div>

      <button
        type="button"
        onClick={handleGenerate}
        className="min-h-[44px] w-full rounded-lg bg-move text-sm font-bold text-surface transition-opacity hover:opacity-90"
      >
        <i className="fa-solid fa-route mr-1.5" aria-hidden="true"></i>
        自动一键规划路径
      </button>

      {error && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-start text-xs text-danger"
        >
          <i
            className="fa-solid fa-triangle-exclamation mr-1.5 mt-0.5"
            aria-hidden="true"
          ></i>
          <span>{error}</span>
        </p>
      )}
    </section>
  );
}
