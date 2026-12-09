import { Move } from '../services/engine';

interface StepItem {
  state: string;
  move: Move | null;
}

interface Props {
  path: StepItem[];
}

export function MetricsCard({ path }: Props) {
  const stepsCount = Math.max(0, path.length - 1);
  let totalDiff = 0;
  let cwCount = 0;
  let ccwCount = 0;

  path.forEach((s) => {
    if (s.move) {
      totalDiff += s.move.difficulty;
      if (s.move.rotation_dir === 'CW') cwCount++;
      if (s.move.rotation_dir === 'CCW') ccwCount++;
    }
  });

  const totalRots = cwCount + ccwCount;
  const cwWidth = totalRots > 0 ? (cwCount / totalRots) * 100 : 50;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center text-sm font-semibold text-teal">
        <i className="fa-solid fa-chart-line mr-2" aria-hidden="true"></i>
        ISU 多样性与难度度量
      </h2>

      <div className="grid grid-cols-2 border-y border-l1">
        <div className="py-3 pr-4">
          <span className="block text-[11px] text-muted">总难度评分</span>
          <span className="font-mono text-2xl font-bold tabular-nums text-teal">
            {totalDiff}
          </span>
        </div>
        <div className="border-l border-l1 py-3 pl-4">
          <span className="block text-[11px] text-muted">完成动作数</span>
          <span className="font-mono text-2xl font-bold tabular-nums text-foot-left">
            {stepsCount}
            <span className="ml-1 text-sm font-normal text-muted">步</span>
          </span>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-ink-2">
            顺时针 (CW)：<strong className="text-foot-left">{cwCount}</strong>
          </span>
          <span className="text-ink-2">
            逆时针 (CCW)：<strong className="text-teal">{ccwCount}</strong>
          </span>
        </div>

        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-l1">
          <div
            className="h-full bg-foot-left transition-all"
            style={{ width: `${cwWidth}%` }}
          />
          <div
            className="h-full bg-teal transition-all"
            style={{ width: `${100 - cwWidth}%` }}
          />
        </div>

        <p className="mt-2 flex items-start text-[11px] text-muted">
          {totalRots > 0 ? (
            cwCount > 0 && ccwCount > 0 ? (
              <>
                <i
                  className="fa-solid fa-circle-check mr-1.5 mt-0.5 text-ok"
                  aria-hidden="true"
                ></i>
                <span className="text-ok">
                  双向平衡良好，符合 ISU 高级别评级要求。
                </span>
              </>
            ) : (
              <>
                <i
                  className="fa-solid fa-triangle-exclamation mr-1.5 mt-0.5 text-warn"
                  aria-hidden="true"
                ></i>
                <span className="text-warn">目前仅包含单一转弯，建议增加交替方向。</span>
              </>
            )
          ) : (
            <>
              <i
                className="fa-solid fa-info-circle mr-1.5 mt-0.5 text-foot-left"
                aria-hidden="true"
              ></i>
              <span>暂不包含显著转体类步法。</span>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
