/** Does one frame of work. Returns true to ask for another. */
type Task = (now: number) => boolean;

const tasks: Task[] = [];
let frame = 0;

function run(now: number) {
  frame = 0;
  let more = false;
  for (const task of [...tasks]) more = task(now) || more;
  if (more) wake();
}

/** Starts the loop if it is resting. */
export function wake() {
  frame ||= requestAnimationFrame(run);
}

/**
 * The one animation loop of the site. It rests when no task asks for more.
 * Scrolling goes first, so the scene is drawn for the position the page has in the same frame.
 */
export function addTask(task: Task, first = false) {
  if (first) tasks.unshift(task);
  else tasks.push(task);
  return () => {
    tasks.splice(tasks.indexOf(task), 1);
  };
}
