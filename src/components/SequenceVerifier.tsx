import { useState } from 'preact/hooks';
import {
  ChoreographyEngine,
  Move,
  VerificationResponse,
  MoveVerificationResponse,
} from '../services/engine';
import { ALL_STATES } from '../domain/models';
import { ChoreographyTrail } from './ChoreographyTrail';

interface StepItem {
  state: string;
  move: Move | null;
}

interface Props {
  engine: ChoreographyEngine;
  onLoadPath: (path: StepItem[]) => void;
}

export function SequenceVerifier({ engine, onLoadPath }: Props) {
  const [mode, setMode] = useState<'state' | 'move'>('state');
  const [startStateSelect, setStartStateSelect] = useState('');
  const [inputVal, setInputVal] = useState('LFO -> LFI -> RFI -> RBO');
  const [stateResult, setStateResult] = useState<VerificationResponse | null>(null);
  const [moveResult, setMoveResult] = useState<MoveVerificationResponse | null>(
    null
  );

  const handleVerify = () => {
    if (!inputVal.trim()) return;

    if (mode === 'state') {
      const res = engine.verifySequence(inputVal);
      setStateResult(res);
      setMoveResult(null);
    } else {
      const moveIds = inputVal
        .split(/->|,|\s+/)
        .map((m) => m.trim().toLowerCase())
        .filter((m) => m.length > 0);

      const res = engine.verifyMoveSequence(
        moveIds,
        startStateSelect ? (startStateSelect as any) : undefined
      );
      setMoveResult(res);
      setStateResult(null);
    }
  };

  const handleLoadStatePath = () => {
    if (!stateResult || !stateResult.valid || !stateResult.transitions) return;
    const path: StepItem[] = [];
    stateResult.transitions.forEach((t, idx) => {
      if (idx === 0) {
        path.push({ state: t.from_state.toString(), move: t.selected_move });
      } else {
        path[path.length - 1].move = t.selected_move;
      }
      path.push({ state: t.to_state.toString(), move: null });
    });
    onLoadPath(path);
  };

  const handleLoadMovePath = () => {
    if (!moveResult || !moveResult.valid || !moveResult.trace) return;
    const path: StepItem[] = [];
    moveResult.trace.forEach((step, idx) => {
      if (idx === 0) {
        path.push({ state: step.from_state.toString(), move: step.move });
      } else {
        path[path.length - 1].move = step.move;
      }
      path.push({ state: step.to_state.toString(), move: null });
    });
    onLoadPath(path);
  };

  const modeBtn = (target: 'state' | 'move', label: string) => (
    <button
      type="button"
      onClick={() => {
        setMode(target);
        setInputVal(
          target === 'state'
            ? 'LFO -> LFI -> RFI -> RBO'
            : 'stroke -> forward_inside_three_turn'
        );
      }}
      aria-pressed={mode === target}
      className={`min-h-[40px] flex-1 rounded-md px-2 text-xs font-semibold transition-colors ${
        mode === target
          ? 'bg-ok text-surface'
          : 'text-muted hover:bg-hover hover:text-ink-2'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center text-sm font-semibold text-ok">
        <i className="fa-solid fa-spell-check mr-2" aria-hidden="true"></i>
        步法序列校验器
      </h2>

      {/* 模式切换 */}
      <div className="flex gap-1 rounded-lg border border-l1 p-1">
        {modeBtn('state', '状态流校验')}
        {modeBtn('move', '步法流校验')}
      </div>

      {mode === 'move' && (
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">
            起始用刃状态（可选，默认自动推导）
          </span>
          <select
            value={startStateSelect}
            onChange={(e) =>
              setStartStateSelect((e.target as HTMLSelectElement).value)
            }
            className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-3 text-sm text-ink-2 outline-none focus:border-ok"
          >
            <option value="">自动推导</option>
            {ALL_STATES.map((s) => (
              <option key={s.toString()} value={s.toString()}>
                {s.toString()}
              </option>
            ))}
          </select>
        </label>
      )}

      <p className="text-[11px] text-muted">
        {mode === 'state'
          ? '对任意输入的边缘状态转移序列进行分析翻译。'
          : '输入一组纯步法动作 ID（逗号、空格或英文箭头隔开），自动推导演化轨迹。'}
      </p>

      <div className="flex flex-col gap-2">
        <input
          type="text"
          value={inputVal}
          onInput={(e) => setInputVal((e.target as HTMLInputElement).value)}
          placeholder={
            mode === 'state'
              ? '例: LFO -> LFI -> RFI -> RBO'
              : '例: stroke -> forward_inside_three_turn'
          }
          aria-label="待校验序列"
          className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-3 text-sm text-ink-2 outline-none focus:border-ok"
        />
        <button
          type="button"
          onClick={handleVerify}
          className="min-h-[44px] w-full rounded-lg bg-ok text-sm font-medium text-surface transition-opacity hover:opacity-90"
        >
          <i className="fa-solid fa-magnifying-glass mr-1.5" aria-hidden="true"></i>
          进行验证解析
        </button>
      </div>

      {/* 结果展示 */}
      {stateResult && (
        <div className="flex flex-col gap-2">
          {!stateResult.valid ? (
            <div className="border-l-2 border-danger pl-3 text-sm">
              <p className="font-semibold text-danger">
                <i className="fa-solid fa-circle-xmark mr-1.5" aria-hidden="true"></i>
                校验失败
              </p>
              <p className="mt-1 text-xs text-ink-2">{stateResult.error}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-l-2 border-ok pl-3">
                <p className="flex items-center text-xs font-bold text-ok">
                  <i className="fa-solid fa-circle-check mr-2" aria-hidden="true"></i>
                  验证成功
                </p>
                <span className="text-[11px] text-muted">
                  总难度 {stateResult.total_difficulty}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLoadStatePath}
                className="w-full rounded-lg border border-l1 p-3 text-left transition-colors hover:border-foot-left/50 hover:bg-hover"
              >
                <ChoreographyTrail
                  path={stateResult.transitions!.reduce<StepItem[]>(
                    (acc, t, idx) => {
                      if (idx === 0)
                        acc.push({
                          state: t.from_state.toString(),
                          move: t.selected_move,
                        });
                      else acc[acc.length - 1].move = t.selected_move;
                      acc.push({ state: t.to_state.toString(), move: null });
                      return acc;
                    },
                    []
                  )}
                  onUndo={() => {}}
                  isMini={true}
                />
                <span className="mt-2 block text-[11px] text-muted">
                  点击载入此路径
                </span>
              </button>

              {stateResult.is_ambiguous && (
                <div className="rounded border border-warn/30 bg-warn/5 p-2 text-[11px] text-warn">
                  <i className="fa-solid fa-circle-nodes mr-1" aria-hidden="true"></i>
                  存在物理歧义候选动作。
                </div>
              )}
            </>
          )}
        </div>
      )}

      {moveResult && (
        <div className="flex flex-col gap-2">
          {!moveResult.valid ? (
            <div className="border-l-2 border-danger pl-3 text-sm">
              <p className="font-semibold text-danger">
                <i className="fa-solid fa-circle-xmark mr-1.5" aria-hidden="true"></i>
                校验失败
              </p>
              <p className="mt-1 text-xs text-ink-2">{moveResult.error}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-l-2 border-ok pl-3">
                <p className="flex items-center text-xs font-bold text-ok">
                  <i className="fa-solid fa-circle-check mr-2" aria-hidden="true"></i>
                  演算成功
                </p>
                <span className="text-[11px] text-muted">
                  总难度 {moveResult.total_difficulty}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLoadMovePath}
                className="w-full rounded-lg border border-l1 p-3 text-left transition-colors hover:border-foot-left/50 hover:bg-hover"
              >
                <ChoreographyTrail
                  path={moveResult.trace!.reduce<StepItem[]>((acc, step, idx) => {
                    if (idx === 0)
                      acc.push({
                        state: step.from_state.toString(),
                        move: step.move,
                      });
                    else acc[acc.length - 1].move = step.move;
                    acc.push({ state: step.to_state.toString(), move: null });
                    return acc;
                  }, [])}
                  onUndo={() => {}}
                  isMini={true}
                />
                <span className="mt-2 block text-[11px] text-muted">
                  点击载入此路径
                </span>
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
