/** Calls back once the page has loaded and painted, and the browser has nothing better to do. */
export function whenIdle(run: () => void) {
  let cancel = () => {};
  const wait = () => {
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(run, { timeout: 5000 });
      cancel = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(run, 300);
      cancel = () => clearTimeout(id);
    }
  };
  if (document.readyState === "complete") wait();
  else window.addEventListener("load", wait, { once: true });
  return () => {
    window.removeEventListener("load", wait);
    cancel();
  };
}
