export function Header() {
  return (
    <header className="flex items-center gap-2.5 border-b border-l1 py-4 sm:py-5">
      <i
        className="fa-solid fa-snowflake text-lg text-foot-left sm:text-xl"
        aria-hidden="true"
      ></i>
      <h1 className="truncate text-sm font-semibold tracking-wide text-ink sm:text-base">
        花样滑冰 FSM 步法编排沙盒
      </h1>
    </header>
  );
}
