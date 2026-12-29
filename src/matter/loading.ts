/** What the visitor reads while each step runs, in order. A step counts only when it has really finished. */
const steps = {
  font: "Gathering blocks",
  forms: "Gathering blocks",
  shaders: "Teaching them to move",
  guide: "Waking K27",
  tuned: "Tuning for your screen",
};
const names = Object.keys(steps) as (keyof typeof steps)[];
const done = new Set<keyof typeof steps>();

export function loaded(step: keyof typeof steps) {
  done.add(step);
  const load = document.getElementById("load");
  if (!load || load.hidden) return;
  const waiting = names.find((name) => !done.has(name));
  load.querySelector("p")!.textContent = waiting ? steps[waiting] : "Ready";
  load.querySelectorAll<HTMLElement>(".bar i").forEach((cell, i, cells) => {
    cell.style.transitionDelay = `${(i % 5) * 45}ms`;
    cell.classList.toggle("on", i < (done.size / names.length) * cells.length);
  });
}

/** Shows the page as it is. For when the 3D is not coming. */
export function skipLoader() {
  const load = document.getElementById("load");
  if (load) load.hidden = true;
}
