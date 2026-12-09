import { useEffect, useRef, useState } from 'preact/hooks';
import { CanvasRenderer, TrackerInfo } from '../web/renderer';
import { computeGeometry, parseState } from '../web/geometry';
import { Move } from '../services/engine';

interface Props {
  path: Array<{ state: string; move: Move | null }>;
}

const BASE_ANIM_DURATION = 1500;
const SPEEDS = [0.5, 1.0, 1.5, 2.0];

/** Full-detail HUD shown over the canvas (fullscreen only, where there is room). */
function TrackerCard({ info }: { info: TrackerInfo | null }) {
  return (
    <div className="anim-overlay absolute left-3 top-3 z-10 sm:left-4 sm:top-4">
      <div className="flex min-w-[190px] flex-col space-y-2 rounded-xl border border-l1 bg-surface/90 p-3 shadow-2xl backdrop-blur-xl sm:min-w-[210px] sm:space-y-3 sm:p-4">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center text-muted">
            <i
              className="fa-solid fa-backward-step mr-1.5 text-faint"
              aria-hidden="true"
            ></i>
            上一动作
          </span>
          <span className="max-w-[100px] truncate font-bold text-ink-2">
            {info?.prevMove ?? '—'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 border-y border-l1 py-2">
          <span className="flex items-center text-xs text-muted">
            <i
              className="fa-solid fa-person-skating mr-1.5 text-foot-left"
              aria-hidden="true"
            ></i>
            滑行状态
          </span>
          <span className="font-mono text-2xl font-black tracking-tighter text-foot-left">
            {info?.state ?? '—'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center text-muted">
            <i
              className="fa-solid fa-forward-step mr-1.5 text-move"
              aria-hidden="true"
            ></i>
            下一动作
          </span>
          <span className="max-w-[100px] truncate font-bold text-move">
            {info?.nextMove ?? '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Inline HUD: a fixed-height single-row status bar below the canvas.
 * Always occupies the same height (even when idle) so starting playback
 * never shifts the layout.
 */
function TrackerBar({ info }: { info: TrackerInfo | null }) {
  return (
    <div className="mt-2 flex h-11 items-center gap-3 rounded-lg border border-l1 bg-surface-2/50 px-3 text-xs">
      <span className="flex min-w-0 flex-1 items-center gap-1.5 text-muted">
        <i
          className="fa-solid fa-backward-step shrink-0 text-[10px] text-faint"
          aria-hidden="true"
        ></i>
        <span className="truncate font-semibold text-ink-2">
          {info?.prevMove ?? '—'}
        </span>
      </span>

      <span className="h-5 w-px shrink-0 bg-l2" aria-hidden="true"></span>

      <span className="shrink-0 font-mono text-base font-black tracking-tight text-foot-left">
        {info?.state ?? '—'}
      </span>

      <span className="h-5 w-px shrink-0 bg-l2" aria-hidden="true"></span>

      <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-muted">
        <span className="truncate font-semibold text-move">
          {info?.nextMove ?? '—'}
        </span>
        <i
          className="fa-solid fa-forward-step shrink-0 text-[10px] text-faint"
          aria-hidden="true"
        ></i>
      </span>
    </div>
  );
}

interface ControlsProps {
  isAnimating: boolean;
  playbackSpeed: number;
  onToggleAnimation: () => void;
  onSpeedChange: (speed: number) => void;
  onToggleFullscreen: () => void;
}

/** Shared playback controls; the wrapper decides pill (fullscreen) vs bar (inline). */
function ControlsContent({
  isAnimating,
  playbackSpeed,
  onToggleAnimation,
  onSpeedChange,
  onToggleFullscreen,
}: ControlsProps) {
  return (
    <div className="flex w-full items-center justify-between gap-2">
      <button
        type="button"
        onClick={onToggleAnimation}
        aria-label={isAnimating ? '暂停回放' : '开始回放'}
        className="flex min-h-[40px] min-w-[40px] items-center justify-center space-x-2 text-foot-left transition-colors hover:text-foot-left/80"
      >
        <i
          className={`fa-solid ${isAnimating ? 'fa-pause' : 'fa-play'} text-lg`}
          aria-hidden="true"
        ></i>
        <span className="hidden text-xs font-bold uppercase tracking-widest sm:inline">
          {isAnimating ? '暂停' : '播放'}
        </span>
      </button>

      <div className="h-4 w-px bg-l2" aria-hidden="true"></div>

      <div className="flex items-center gap-1">
        {SPEEDS.map((speed) => (
          <button
            key={speed}
            type="button"
            onClick={() => onSpeedChange(speed)}
            aria-pressed={playbackSpeed === speed}
            className={`speed-btn min-h-[36px] rounded border border-transparent px-2 py-0.5 text-[10px] ${
              playbackSpeed === speed
                ? 'active'
                : 'text-faint hover:text-ink-2'
            }`}
          >
            {speed.toFixed(1)}x
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-l2" aria-hidden="true"></div>

      <button
        type="button"
        onClick={onToggleFullscreen}
        aria-label="切换全屏"
        className="flex min-h-[40px] min-w-[40px] items-center justify-center text-muted transition-colors hover:text-ink"
      >
        <i className="fa-solid fa-expand" aria-hidden="true"></i>
      </button>
    </div>
  );
}

export function CanvasView({ path }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const drawPathRef = useRef<() => void>(() => {});

  const [isAnimating, setIsAnimating] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [trackerInfo, setTrackerInfo] = useState<TrackerInfo | null>(null);
  const [tooltipText, setTooltipText] = useState<string>('--');
  const [tooltipLeft, setTooltipLeft] = useState<number>(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new CanvasRenderer(canvasRef.current);
    }
  }, []);

  // Track fullscreen so the HUD/controls can switch between inline bars and overlays.
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const drawPath = () => {
    const canvas = canvasRef.current;
    if (!canvas || !rendererRef.current) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const displayW = Math.max(1, Math.floor(rect.width));
    const displayH = Math.max(1, Math.floor(rect.height));
    const backingW = Math.round(displayW * dpr);
    const backingH = Math.round(displayH * dpr);

    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }

    rendererRef.current.dpr = dpr;

    const geometry = computeGeometry(path);
    rendererRef.current.draw(geometry);

    const fFactor = document.fullscreenElement
      ? rendererRef.current.zoomFactor
      : 1.0;
    const tracker = rendererRef.current.drawTracker(
      geometry,
      animProgress,
      fFactor
    );
    setTrackerInfo(tracker);
  };

  drawPathRef.current = drawPath;

  // Redraw whenever the path, playback head or fullscreen state changes.
  useEffect(() => {
    drawPath();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, animProgress, isFullscreen]);

  // Keep the backing store in sync with layout (rotation / resize / fullscreen).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => drawPathRef.current());
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  // Animation loop
  useEffect(() => {
    if (!isAnimating) return;

    let lastTime = performance.now();
    let animationFrameId: number;

    const loop = (timestamp: number) => {
      if (isDraggingRef.current) {
        animationFrameId = requestAnimationFrame(loop);
        return;
      }

      const deltaTime = timestamp - lastTime;
      lastTime = timestamp;

      const totalSteps = Math.max(1, path.length - 1);
      const totalDuration = (totalSteps * BASE_ANIM_DURATION) / playbackSpeed;

      setAnimProgress((prev) => {
        const next = prev + deltaTime / totalDuration;
        if (next >= 1.0) {
          setIsAnimating(false);
          return 1.0;
        }
        return next;
      });

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isAnimating, playbackSpeed, path.length]);

  const toggleAnimation = () => {
    if (path.length <= 1) return;
    if (isAnimating) {
      setIsAnimating(false);
    } else {
      if (animProgress >= 1.0) setAnimProgress(0);
      setIsAnimating(true);
    }
  };

  const toggleFullscreen = () => {
    const container = document.getElementById('canvas-container');
    if (!document.fullscreenElement && container) {
      container.requestFullscreen().catch((err) => {
        console.error(`无法进入全屏模式: ${err.message}`);
      });
    } else if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  };

  /** Map a horizontal pointer position onto the playback head. */
  const seek = (clientX: number) => {
    const el = progressRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const progress = Math.max(
      0,
      Math.min(1, (clientX - rect.left) / rect.width)
    );
    setAnimProgress(progress);
  };

  const handlePointerDown = (e: PointerEvent) => {
    const el = e.currentTarget as HTMLElement;
    isDraggingRef.current = true;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    seek(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent) => {
    const el = progressRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;

    if (e.pointerType === 'mouse') {
      setTooltipLeft(x);
      setShowTooltip(true);
      const ratio = Math.max(0, Math.min(1, x / rect.width));
      setTooltipText(`${Math.round(ratio * 100)}%`);
    }

    if (isDraggingRef.current) seek(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent) => {
    isDraggingRef.current = false;
    const el = e.currentTarget as HTMLElement;
    try {
      el.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const handleProgressKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.shiftKey ? 0.1 : 0.02;
    setAnimProgress((prev) =>
      Math.max(0, Math.min(1, prev + (e.key === 'ArrowRight' ? step : -step)))
    );
  };

  const geometry = computeGeometry(path);
  const totalLength = geometry.arcs.reduce((acc, arc) => acc + arc.length, 0);

  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-faint">
        <span className="flex items-center">
          <i
            className="fa-solid fa-person-skating mr-2 text-foot-left"
            aria-hidden="true"
          ></i>
          轨迹动态模拟
        </span>
        <span className="tabular-nums">
          {Math.round(animProgress * 100)}%
        </span>
      </div>

      <div
        id="canvas-container"
        className="group relative overflow-hidden rounded-xl border border-l1 bg-sunken"
      >
        {/* Fullscreen HUD + controls: only rendered where there is room. */}
        {isFullscreen && (
          <TrackerCard info={trackerInfo} />
        )}

        {/* Progress control: thin visually, comfortable to touch. */}
        <div
          ref={progressRef}
          role="slider"
          tabIndex={0}
          aria-label="回放进度"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(animProgress * 100)}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setShowTooltip(false)}
          onKeyDown={handleProgressKey}
          className="progress-container absolute inset-x-0 bottom-0 z-20 h-1.5 touch-none overflow-visible bg-surface/80"
        >
          {/* Segments Layer */}
          <div className="absolute inset-0 flex h-full w-full overflow-hidden opacity-40">
            {totalLength > 0 &&
              geometry.arcs.map((arc, idx) => {
                const widthPercent = (arc.length / totalLength) * 100;
                const isLeft = parseState(arc.state).isLeft;
                return (
                  <div
                    key={idx}
                    className="timeline-segment"
                    style={{
                      width: `${widthPercent}%`,
                      backgroundColor: isLeft
                        ? 'var(--accent-left)'
                        : 'var(--accent-right)',
                    }}
                  />
                );
              })}
          </div>

          {/* Progress Bar */}
          <div
            id="anim-progress-bar"
            className="pointer-events-none relative z-10 h-full bg-ink/40 shadow-[0_0_8px_var(--text-primary)]"
            style={{ width: `${animProgress * 100}%` }}
          >
            <div className="absolute right-0 top-0 h-full w-0.5 bg-ink"></div>
          </div>

          {/* Tooltip */}
          {showTooltip && (
            <div
              id="progress-tooltip"
              className="absolute bottom-4 z-30 whitespace-nowrap text-[10px] text-ink-2"
              style={{ left: `${tooltipLeft}px`, opacity: 1 }}
            >
              {tooltipText}
            </div>
          )}
        </div>

        {/* Fullscreen-only floating controls. */}
        {isFullscreen && (
          <div
            id="fullscreen-controls"
            className="pointer-events-none absolute bottom-6 left-1/2 z-30 -translate-x-1/2 opacity-100 transition-opacity duration-300 focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100"
          >
            <div className="pointer-events-auto flex items-center rounded-full border border-l1 bg-surface/90 px-4 py-2 shadow-2xl backdrop-blur-xl sm:px-6 sm:py-2.5">
              <ControlsContent
                isAnimating={isAnimating}
                playbackSpeed={playbackSpeed}
                onToggleAnimation={toggleAnimation}
                onSpeedChange={setPlaybackSpeed}
                onToggleFullscreen={toggleFullscreen}
              />
            </div>
          </div>
        )}

        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: 'clamp(280px, 45vh, 560px)' }}
        />
      </div>

      {/* Inline HUD + controls: fixed-height bars below the canvas, never cover the trail. */}
      {!isFullscreen && (
        <>
          <TrackerBar info={trackerInfo} />
          <div className="mt-2 flex h-11 items-center rounded-lg border border-l1 bg-surface-2/50 px-2">
            <ControlsContent
              isAnimating={isAnimating}
              playbackSpeed={playbackSpeed}
              onToggleAnimation={toggleAnimation}
              onSpeedChange={setPlaybackSpeed}
              onToggleFullscreen={toggleFullscreen}
            />
          </div>
        </>
      )}
    </div>
  );
}
