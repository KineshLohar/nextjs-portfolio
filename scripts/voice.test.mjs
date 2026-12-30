import assert from "node:assert/strict";

import { pitchOf, reportOf } from "../src/matter/voice.ts";

const rate = 48000;
const voice = (pitch) => Float32Array.from({ length: 2048 }, (_, i) => [1, 0.6, 0.4].reduce((sum, level, k) => sum + level * 0.1 * Math.sin((2 * Math.PI * pitch * (k + 1) * i) / rate), 0));
for (const pitch of [85, 120, 210, 330]) assert.ok(Math.abs(pitchOf(voice(pitch), rate) - pitch) < pitch * 0.03, `${pitch} Hz is heard as ${pitchOf(voice(pitch), rate)}`);
let seed = 7;
const noise = Float32Array.from({ length: 2048 }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.2);
assert.equal(pitchOf(noise, rate), 0, "noise has no pitch");

const moments = (count, loud, pitch = 0) => Array(count).fill({ loud, pitch });
assert.equal(reportOf(moments(200, 0.001)), undefined, "silence is no answer");
assert.deepEqual(
  reportOf([...moments(20, 0), ...moments(40, 0.1, 120), ...moments(15, 0), ...moments(40, 0.1, 180), ...moments(4, 0), ...moments(20, 0.1, 180), ...moments(30, 0)]),
  { seconds: 5.95, pauses: 1, low: 120, high: 180 },
);
console.log("voice: ok");
