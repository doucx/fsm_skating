import { useState } from 'preact/hooks';
import { ChoreographyEngine, Move } from '../services/engine';
import { State, ALL_STATES, getNaturalCurvature } from '../domain/models';
import { CanvasView } from './CanvasView';
import { ChoreographyTrail } from './ChoreographyTrail';

interface StepItem {
  state: string;
  move: Move | null;
}

interface Props {
  engine: ChoreographyEngine;
  path: StepItem[];
  onSelectStartState: (stateStr: string) => void;
  onChooseNextMove: (nextState: State, move: Move) => void;
  onUndoMove: () => void;
  onReset: () => void;
  onImportPath: (importedPath: StepItem[]) => void;
}

const STATE_DESC_MAP: Record<string, string> = {
  LFO: '左脚 (L) | 向前 (F) | 外刃 (O)',
  LFI: '左脚 (L) | 向前 (F) | 内刃 (I)',
  LBO: '左脚 (L) | 向后 (B) | 外刃 (O)',
  LBI: '左脚 (L) | 向后 (B) | 内刃 (I)',
  RFO: '右脚 (R) | 向前 (F) | 外刃 (O)',
  RFI: '右脚 (R) | 向前 (F) | 内刃 (I)',
  RBO: '右脚 (R) | 向后 (B) | 外刃 (O)',
  RBI: '右脚 (R) | 向后 (B) | 内刃 (I)',
};

type Feedback = { type: 'error' | 'ok'; text: string } | null;

export function ManualChoreographer({
  engine,
  path,
  onSelectStartState,
  onChooseNextMove,
  onUndoMove,
  onReset,
  onImportPath,
}: Props) {
  const [maxDiff, setMaxDiff] = useState(5);
  const [copySuccess, setCopySuccess] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [feedback, setFeedback] = useState<Feedback>(null);

  const currStep = path[path.length - 1];
  const currStateObj = State.fromString(currStep.state);
  const options = engine.getPossibleTransitions(currStateObj, maxDiff);

  const curve = getNaturalCurvature(currStateObj);
  const isCW = curve === 'CW';

  const trajectorySource = JSON.stringify(
    path.map((s) => ({
      state: s.state,
      move_id: s.move ? s.move.id : null,
    }))
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trajectorySource);
      setCopySuccess(true);
      setFeedback({ type: 'ok', text: '已复制到剪贴板' });
      setTimeout(() => setCopySuccess(false), 1500);
    } catch (e) {
      console.error('复制失败: ', e);
      setFeedback({ type: 'error', text: '复制失败，请手动选择文本复制。' });
    }
  };

  const handleImport = () => {
    const raw = jsonText.trim() || trajectorySource;
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        setFeedback({ type: 'error', text: '请输入合法的 JSON 数组。' });
        return;
      }
      const statesList = parsed.map((item) => item.state).filter(Boolean);
      if (statesList.length < 1) {
        setFeedback({ type: 'error', text: '数据中未包含有效状态。' });
        return;
      }

      if (statesList.length === 1) {
        onImportPath([{ state: statesList[0], move: null }]);
        setFeedback({ type: 'ok', text: '已导入 1 个状态。' });
        return;
      }

      const seq = statesList.join(' -> ');
      const res = engine.verifySequence(seq);
      if (!res.valid || !res.transitions) {
        setFeedback({ type: 'error', text: `校验未通过：${res.error}` });
        return;
      }

      const newPath: StepItem[] = [];
      for (let i = 0; i < res.transitions.length; i++) {
        const t = res.transitions[i];
        const expectedMoveId = parsed[i] ? parsed[i].move_id : null;
        let matchedMove = t.candidate_moves.find((m) => m.id === expectedMoveId);
        if (!matchedMove) matchedMove = t.selected_move;

        newPath.push({
          state: t.from_state.toString(),
          move: matchedMove,
        });
      }
      const lastT = res.transitions[res.transitions.length - 1];
      newPath.push({
        state: lastT.to_state.toString(),
        move: null,
      });

      onImportPath(newPath);
      setFeedback({ type: 'ok', text: `已导入并校验通过 ${newPath.length} 个状态。` });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setFeedback({ type: 'error', text: `解析失败：${message}` });
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center text-sm font-semibold text-ink-2">
          <i
            className="fa-solid fa-compass mr-2 text-foot-left"
            aria-hidden="true"
          ></i>
          手动编排
        </h2>
        <button
          type="button"
          onClick={onReset}
          className="flex min-h-[36px] items-center rounded-lg px-3 text-xs text-danger transition-colors hover:bg-hover"
        >
          <i className="fa-solid fa-rotate-left mr-1.5" aria-hidden="true"></i>
          重置编排
        </button>
      </div>

      {/* 参数设定 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">起始状态</span>
          <select
            value={path[0].state}
            onChange={(e) =>
              onSelectStartState((e.target as HTMLSelectElement).value)
            }
            className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-3 text-sm text-ink-2 outline-none focus:border-foot-left"
          >
            {ALL_STATES.map((s) => (
              <option key={s.toString()} value={s.toString()}>
                {s.toString()} — {STATE_DESC_MAP[s.toString()]}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] text-muted">最大动作难度</span>
          <select
            value={maxDiff}
            onChange={(e) =>
              setMaxDiff(parseInt((e.target as HTMLSelectElement).value))
            }
            className="min-h-[44px] w-full rounded-lg border border-l1 bg-surface-2 px-3 text-sm text-ink-2 outline-none focus:border-foot-left"
          >
            <option value={5}>难度 5 (全动作开放)</option>
            <option value={4}>难度 4 (不包含后外转三等)</option>
            <option value={3}>难度 3 (基础蹬冰/中度动作)</option>
            <option value={1}>难度 1 (标准蹬冰步)</option>
          </select>
        </label>
      </div>

      {/* Canvas 渲染区 */}
      <CanvasView path={path} />

      {/* 当前状态：左侧强调线，不用卡片 */}
      <div className="flex items-center gap-3 border-l-2 border-foot-left pl-3">
        <div className="min-w-[64px] rounded-lg bg-foot-left px-3 py-2 text-center">
          <span className="text-xl font-bold tracking-wider text-surface">
            {currStep.state}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium text-ink-2">
            {STATE_DESC_MAP[currStep.state] || ''}
          </h3>
          <p className="mt-0.5 flex items-center text-xs text-muted">
            <i
              className="fa-solid fa-yin-yang mr-1 text-faint"
              aria-hidden="true"
            ></i>
            滑行惯性圆弧：
            <span
              className={`ml-1 font-semibold ${
                isCW ? 'text-foot-left' : 'text-teal'
              }`}
            >
              {isCW ? 'CW 顺时针 ↻' : 'CCW 逆时针 ↺'}
            </span>
          </p>
        </div>
      </div>

      {/* 已规划轨迹 */}
      <div className="border-t border-l1 pt-4">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">
          已规划轨迹
        </h3>
        <ChoreographyTrail path={path} onUndo={onUndoMove} />
      </div>

      {/* 源码导入导出 */}
      <div className="border-t border-l1 pt-4">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">
          轨迹源码（导入 / 导出）
        </h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            rows={3}
            value={jsonText || trajectorySource}
            onInput={(e) =>
              setJsonText((e.target as HTMLTextAreaElement).value)
            }
            aria-label="轨迹源码"
            className="min-h-[88px] flex-1 rounded-lg border border-l1 bg-sunken p-3 font-mono text-xs text-ok outline-none focus:border-foot-left"
          />
          <div className="flex justify-center gap-2 sm:flex-col sm:justify-center">
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[44px] min-w-[80px] items-center justify-center space-x-1 rounded-lg border border-l1 px-3 text-xs text-ink-2 transition-colors hover:bg-hover"
            >
              <i
                className={`fa-solid ${
                  copySuccess ? 'fa-check text-ok' : 'fa-copy'
                }`}
                aria-hidden="true"
              ></i>
              <span>{copySuccess ? '已复制' : '复制'}</span>
            </button>
            <button
              type="button"
              onClick={handleImport}
              className="flex min-h-[44px] min-w-[80px] items-center justify-center space-x-1 rounded-lg border border-foot-left/40 px-3 text-xs text-foot-left transition-colors hover:bg-foot-left/10"
            >
              <i className="fa-solid fa-file-import" aria-hidden="true"></i>
              <span>导入</span>
            </button>
          </div>
        </div>
        {feedback && (
          <p
            role="status"
            aria-live="polite"
            className={`mt-2 flex items-start text-xs ${
              feedback.type === 'error' ? 'text-danger' : 'text-ok'
            }`}
          >
            <i
              className={`fa-solid ${
                feedback.type === 'error'
                  ? 'fa-circle-xmark'
                  : 'fa-circle-check'
              } mr-1.5 mt-0.5`}
              aria-hidden="true"
            ></i>
            <span>{feedback.text}</span>
          </p>
        )}
      </div>

      {/* FSM 引擎推荐分支 */}
      <div className="border-t border-l1 pt-4">
        <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-faint">
          <i
            className="fa-solid fa-arrow-down mr-1.5 text-foot-left"
            aria-hidden="true"
          ></i>
          推荐分支
        </h3>
        <div className="max-h-[280px] overflow-y-auto">
          {options.length === 0 ? (
            <p className="rounded-lg border border-danger/30 bg-danger/5 p-2 text-xs text-danger">
              <i
                className="fa-solid fa-triangle-exclamation mr-1.5"
                aria-hidden="true"
              ></i>
              当前状态下没有符合最大难度限制的有效滑行变体，请放宽难度限制。
            </p>
          ) : (
            options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChooseNextMove(opt.target_state, opt.move)}
                className="group flex min-h-[56px] w-full items-center justify-between gap-3 border-b border-l1 px-1 py-3 text-left transition-colors hover:bg-hover"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-sm font-bold tracking-wider text-ink">
                      {currStep.state}
                    </span>
                    <i
                      className="fa-solid fa-chevron-right text-[9px] text-faint"
                      aria-hidden="true"
                    ></i>
                    <span className="font-mono text-sm font-bold tracking-wider text-foot-left">
                      {opt.target_state.toString()}
                    </span>
                    {opt.move.rotation_dir === 'CW' && (
                      <span className="rounded-md border border-foot-left/30 bg-foot-left/10 px-1.5 py-0.5 text-[10px] text-foot-left">
                        ↻ 顺旋转
                      </span>
                    )}
                    {opt.move.rotation_dir === 'CCW' && (
                      <span className="rounded-md border border-teal/30 bg-teal/10 px-1.5 py-0.5 text-[10px] text-teal">
                        ↺ 逆旋转
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate text-xs text-muted">
                    {opt.move.name}
                  </div>
                </div>
                <span className="shrink-0 rounded border border-l1 bg-surface-2 px-2 py-1 text-xs font-semibold text-foot-left">
                  {opt.move.difficulty}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
