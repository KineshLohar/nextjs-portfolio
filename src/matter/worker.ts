// Builds the forms beside the page, so that the page never waits for them.
import type { Order } from "./forge";
import { make } from "./smith";

addEventListener("message", ({ data: { id, side, ...order } }: MessageEvent<Order & { id: number; side: number }>) => {
  make(side, order).then(
    (part) => postMessage({ id, part }, { transfer: part ? [part.buffer] : [] }),
    (error) => postMessage({ id, error: String(error) }),
  );
});
