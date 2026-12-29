import { lying } from "./between";
import { S } from "./store";

let context: AudioContext | undefined,
  frame = 0;

function click(audio: AudioContext, out: AudioNode, at: number) {
  const tone = new OscillatorNode(audio, { type: "triangle", frequency: 1100 + Math.random() ** 2 * 2600 }),
    level = new GainNode(audio, { gain: 0 }),
    place = new StereoPannerNode(audio, { pan: Math.random() * 1.2 - 0.6 });
  level.gain.setValueAtTime(0.012 + Math.random() * 0.03, at);
  level.gain.exponentialRampToValueAtTime(0.0001, at + 0.02 + Math.random() * 0.035);
  tone.connect(level).connect(place).connect(out);
  tone.start(at);
  tone.stop(at + 0.06);
}

/** A soft click for blocks that land, and a low hum while they fly. The browser makes both, so there are no files. */
function start() {
  const audio = new AudioContext(),
    out = new DynamicsCompressorNode(audio),
    hum = new GainNode(audio, { gain: 0 }),
    dark = new BiquadFilterNode(audio, { type: "lowpass", frequency: 160 });
  out.connect(audio.destination);
  for (const frequency of [73.4, 74.1, 110.4]) {
    const voice = new OscillatorNode(audio, { type: "sawtooth", frequency });
    voice.connect(dark);
    voice.start();
  }
  dark.connect(hum).connect(out);

  let was = { still: 1, from: S.from, to: S.to, mix: S.mix, hop: S.hop, t: S.hop.t },
    owed = 0,
    then = performance.now();
  const listen = (time: number) => {
    frame = requestAnimationFrame(listen);
    const dt = Math.min(0.1, Math.max(0.001, (time - then) / 1000)),
      flies = S.hop.t < 1,
      same = was.from === S.from && was.to === S.to && was.hop === S.hop,
      still = flies ? lying({ mix: S.hop.t, building: false }) : lying(S),
      speed = (same ? Math.abs(flies ? S.hop.t - was.t : S.mix - was.mix) : 0) / dt;
    then = time;
    hum.gain.setTargetAtTime(Math.min(1, speed * 1.6) * (1 - still) * 0.16, audio.currentTime, 0.09);
    dark.frequency.setTargetAtTime(150 + Math.min(1, speed) * 190, audio.currentTime, 0.12);
    owed = Math.min(4, owed + Math.max(0, still - was.still) * 70);
    for (; owed >= 1; owed--) click(audio, out, audio.currentTime + Math.random() * 0.05);
    was = { still, from: S.from, to: S.to, mix: S.mix, hop: S.hop, t: S.hop.t };
  };
  frame = requestAnimationFrame(listen);
  return audio;
}

const rest = () => (document.hidden ? context?.suspend() : context?.resume());
/** Off until the visitor turns it on. A hidden page is silent. */
export function sound(on: boolean) {
  cancelAnimationFrame(frame);
  context?.close();
  context = on ? start() : undefined;
  document[on ? "addEventListener" : "removeEventListener"]("visibilitychange", rest);
}
