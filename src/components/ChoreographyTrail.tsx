import { Move } from '../services/engine';

export interface StepItem {
  state: string;
  move: Move | null;
}

interface Props {
  path: StepItem[];
  onUndo: () => void;
  isMini?: boolean;
  /** Disable the built-in horizontal scroll (used inside result buttons). */
  scrollable?: boolean;
}

export function ChoreographyTrail({
  path,
  onUndo,
  isMini = false,
  scrollable = true,
}: Props) {
  const size = isMini
    ? {
        state: 'px-1.5 py-0.5 text-[10px]',
        move: 'px-1.5 py-0.5 text-[9px]',
        diff: 'text-[7px]',
        arrow: 'text-[8px]',
      }
    : {
        state: 'px-2.5 py-1 text-xs',
        move: 'px-2.5 py-1 text-[10px]',
        diff: 'text-[8px]',
        arrow: 'text-[9px]',
      };

  const trail = (
    <div
      className={`flex items-center gap-1.5 ${
        scrollable ? 'trail-scroll' : 'flex-wrap'
      } flex-nowrap`}
    >
      {path.map((step, idx) => {
        const miniName = step.move ? step.move.name.split(' ')[0] : '';
        const rotIcon = step.move?.rotation_dir
          ? step.move.rotation_dir === 'CW'
            ? ' ↻'
            : ' ↺'
          : '';

        return (
          <span key={idx} className="flex shrink-0 items-center">
            <span
              className={`${size.state} flex shrink-0 items-center rounded-md border border-foot-left/30 bg-foot-left/10 font-mono font-bold tracking-wider text-foot-left`}
            >
              {step.state}
            </span>

            {step.move && (
              <>
                <i
                  className={`fa-solid fa-chevron-right ${size.arrow} px-0.5 text-faint`}
                  aria-hidden="true"
                ></i>
                <div
                  className={`flex shrink-0 items-center space-x-1.5 ${size.move} rounded-md border border-move/40 bg-move/10 font-semibold text-move`}
                >
                  <span className="tracking-tight">
                    {miniName}
                    {rotIcon}
                  </span>
                  <span
                    className={`${size.diff} rounded-[3px] bg-move px-1 py-0.2 font-extrabold leading-none text-surface`}
                  >
                    {step.move.difficulty}
                  </span>
                </div>
              </>
            )}
          </span>
        );
      })}
    </div>
  );

  if (isMini) return trail;

  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">{trail}</div>
      {path.length > 1 && (
        <button
          type="button"
          onClick={onUndo}
          className="shrink-0 rounded-md border border-l1 px-2.5 py-1.5 text-xs text-danger transition-colors hover:bg-hover"
        >
          <i className="fa-solid fa-arrow-rotate-left mr-1" aria-hidden="true"></i>
          回撤
        </button>
      )}
    </div>
  );
}
