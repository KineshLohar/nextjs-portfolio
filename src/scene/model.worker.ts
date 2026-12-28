import { buildModel } from "./model";

// Building the points takes a while on a slow phone, so it happens away from the page.
const model = buildModel();
self.postMessage(model, { transfer: [model.positions.buffer, model.normals.buffer, model.infos.buffer] });
