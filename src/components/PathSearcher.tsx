import { useState } from 'preact/hooks';
import { ChoreographyEngine, Move } from '../services/engine';
import { ALL_STATES, State } from '../domain/models';
import { ChoreographyTrail } from './ChoreographyTrail';

interface StepItem {
  state: string;
  move: Move | null;
}

interface Props {
  engine: ChoreographyEngine;
  onLoadPath: (path: StepItem[]) => void;
}

interface WeightSliderProps {
  label: string;
  value: number;
  max: number;
  step: number;
  color: string;
  onChange: (v: number) => void;
}

function WeightSlider({
  label,
  value,
  max,
  step,
  color,
  onChange,
}: WeightSliderProps) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-[11px]">
        <span className="text-muted">{label}</span>
        <span className="font-mono tabular-nums" style={{ color }}>
          {value.toFixed(1)}
        </span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        step={step}
        value={value}
        onInput={(e) =>
          onChange(parseFloat((e.target as HTMLInputElement).value))
        }
        className="h-1 w-full cursor-pointer appearance-none rounded-lg bg-l1 accent-foot-left"
        style={{ accentColor: color }}
      />
    </label>
  );
}

export function PathSearcher({ engine, onLoadPath }: Props) {
  const [tabMode, setTabMode] = useState<'basic' | 'advanced'>('basic');
  const [startState, setStartState] = useState('RFO');
  const [endState, setEndState] = useState('LBO');
  const [interCount, setInterCount] = useState(2);
  const [maxDiff, setMaxDiff] = useState(5);
  const [maxResults, setMaxResults] = useState(10);

  const [wStep, setWStep] = useState(10.0);
  const [wDiff, setWDiff] = useState(3.0);
  const [wBalance, setWBalance] = useState(15.0);
  const [wDiversity, setWDiversity] = useState(20.0);

  const [results, setResults] = useState<Array<Array<[State, Move | null]>> | null>(
    null
  );

  const handleSearch = () => {
    const startObj = State.fromString(startState);
    const endObj = State.fromString(endState);
    const weights = {
      step_cost: wStep,
      difficulty_bonus: wDiff,
      balance_penalty: wBalance,
      diversity_penalty: wDiversity,
    };

    const paths = engine.searchPaths(
      startObj,
      endObj,
      interCount,
      maxDiff,
      maxResults,
      weights
    );
    setResults(paths);
  };

  const handleSelectRoute = (route: Array<[State, Move | null]>) => {
    const path: StepItem[] = route.map(([s, m]) => ({
      state: s.toString(),
      move: m,
    }));
    onLoadPath(path);
  };

  const tabBtn = (target: 'basic' | 'advanced', label: string) => (
    <button
      type="button"
      onClick={() => setTabMode(target)}
      aria-pressed={tabMode === target}
      className={`min-h-[32px] rounded-md px-2.5 text-[11px] font-bold transition-colors ${
        tabMode === target
          ? 'bg-foot-left text-surface'
          : 'text-muted hover:text-ink-2'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center text-sm font-semibold text-foot-left">
          <i className="fa-solid fa-route mr-2" aria-hidden="true"></i>
          物理路径搜索器
        </h2>
        <div className="flex gap-1 rounded-lg border border-l1 p-1">
          {tabBtn('basic', '基础')}
          {tabBtn('advanced', '高级')}
        </div>
      </div>

      <p className="text-[11px] text-muted">
        基于物理规则与启发式度量，检索起止状态间指定步数的最优路径方案。
      </p>

      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">起始用刃状态</span>
            <select
              value={startState}
              onChange={(e) =>
                setStartState((e.target as HTMLSelectElement).value)
              }
              className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-2 text-sm text-ink-2 outline-none focus:border-foot-left"
            >
              {ALL_STATES.map((s) => (
                <option key={s.toString()} value={s.toString()}>
                  {s.toString()}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">结束用刃状态</span>
            <select
              value={endState}
              onChange={(e) =>
                setEndState((e.target as HTMLSelectElement).value)
              }
              className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-2 text-sm text-ink-2 outline-none focus:border-foot-left"
            >
              {ALL_STATES.map((s) => (
                <option key={s.toString()} value={s.toString()}>
                  {s.toString()}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">中间状态数</span>
            <input
              type="number"
              value={interCount}
              min={0}
              onInput={(e) =>
                setInterCount(parseInt((e.target as HTMLInputElement).value) || 0)
              }
              className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-2 text-sm text-ink-2 outline-none focus:border-foot-left"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">最大难度</span>
            <input
              type="number"
              value={maxDiff}
              min={1}
              max={5}
              onInput={(e) =>
                setMaxDiff(parseInt((e.target as HTMLInputElement).value) || 1)
              }
              className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-2 text-sm text-ink-2 outline-none focus:border-foot-left"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] text-muted">结果数量</span>
            <input
              type="number"
              value={maxResults}
              min={1}
              onInput={(e) =>
                setMaxResults(parseInt((e.target as HTMLInputElement).value) || 1)
              }
              className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-2 text-sm text-ink-2 outline-none focus:border-foot-left"
            />
          </label>
        </div>

        {tabMode === 'advanced' && (
          <div className="flex flex-col gap-3 border-l-2 border-foot-left/50 bg-sunken p-3">
            <h4 className="flex items-center text-[11px] font-bold uppercase tracking-widest text-foot-left">
              <i className="fa-solid fa-sliders mr-2" aria-hidden="true"></i>
              A* 启发式搜索权重
            </h4>

            <WeightSlider
              label="单步执行代价"
              value={wStep}
              max={50}
              step={0.5}
              color="var(--accent-left)"
              onChange={setWStep}
            />
            <WeightSlider
              label="难度奖励系数"
              value={wDiff}
              max={20}
              step={0.1}
              color="var(--accent-move)"
              onChange={setWDiff}
            />
            <WeightSlider
              label="方向失调惩罚"
              value={wBalance}
              max={50}
              step={0.5}
              color="var(--accent-teal)"
              onChange={setWBalance}
            />
            <WeightSlider
              label="多样性惩罚"
              value={wDiversity}
              max={50}
              step={0.5}
              color="var(--accent-danger)"
              onChange={setWDiversity}
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleSearch}
          className="min-h-[44px] w-full rounded-lg bg-foot-left text-sm font-medium text-surface transition-opacity hover:opacity-90"
        >
          <i className="fa-solid fa-magnifying-glass mr-1.5" aria-hidden="true"></i>
          一键检索可行路径
        </button>
      </div>

      {/* 检索结果路线列表 */}
      {results && (
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center text-[11px] font-semibold uppercase tracking-wider text-faint">
            <i className="fa-solid fa-arrow-down mr-1.5 text-foot-left" aria-hidden="true"></i>
            检索结果
          </h3>
          {results.length === 0 ? (
            <p className="rounded-lg border border-danger/30 bg-danger/5 p-2 text-xs text-danger">
              <i
                className="fa-solid fa-triangle-exclamation mr-1.5"
                aria-hidden="true"
              ></i>
              未检索到任何合规路径，请调整起止用刃、间隔数或放宽难度限制。
            </p>
          ) : (
            <div className="max-h-[320px] overflow-y-auto">
              {results.map((route, idx) => {
                const totalDiff = route.reduce(
                  (sum, step) => sum + (step[1] ? step[1].difficulty : 0),
                  0
                );
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectRoute(route)}
                    className="group flex min-h-[56px] w-full items-center justify-between gap-3 border-b border-l1 px-1 py-3 text-left transition-colors hover:bg-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <ChoreographyTrail
                        path={route.map(([s, m]) => ({
                          state: s.toString(),
                          move: m,
                        }))}
                        onUndo={() => {}}
                        isMini={true}
                      />
                    </div>
                    <span className="shrink-0 rounded border border-l1 bg-surface-2 px-2 py-1 text-[11px] font-semibold text-foot-left">
                      {totalDiff}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
