/**
 * Runs the task when a new page has its scroll position. After Back or Forward the browser puts the old position back,
 * but only shortly after the page has changed. Without a scroll, the task runs after three frames.
 */
export function whenScrolled(task: () => void) {
  let frame = 0;
  let left = 3;
  const before = scrollY;
  const cancel = () => {
    cancelAnimationFrame(frame);
    removeEventListener("scroll", run);
  };
  const run = () => {
    cancel();
    task();
  };
  const wait = () => {
    // The event may come a frame later than the scroll.
    if (left-- === 0 || scrollY !== before) run();
    else frame = requestAnimationFrame(wait);
  };
  addEventListener("scroll", run);
  wait();
  return cancel;
}
