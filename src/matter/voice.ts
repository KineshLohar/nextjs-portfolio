/** One moment of a voice: how loud it is, and its pitch in Hz, or 0 without one. */
export type Moment = { loud: number; pitch: number };
export type VoiceReport = { seconds: number; pauses: number; low: number; high: number };

/** Moments a second. */
const pace = 20;
const quiet = 0.012;

/** The pitch of a sound: the shortest time after which its wave repeats. */
export function pitchOf(wave: Float32Array, rate: number) {
  const longest = Math.floor(rate / 70),
    shortest = Math.floor(rate / 400),
    n = wave.length - longest,
    likeness: number[] = [];
  let best = 0;
  for (let lag = shortest; lag <= longest; lag++) {
    let same = 0,
      a = 0,
      b = 0;
    for (let i = 0; i < n; i += 2) {
      same += wave[i] * wave[i + lag];
      a += wave[i] ** 2;
      b += wave[i + lag] ** 2;
    }
    likeness[lag] = same / (Math.sqrt(a * b) || 1);
    best = Math.max(best, likeness[lag]);
  }
  if (best < 0.7) return 0;
  // Two or three repeats are just as alike as one, so the first good one counts.
  let lag = shortest;
  while (likeness[lag] < best * 0.93) lag++;
  while (likeness[lag + 1] > likeness[lag]) lag++;
  return rate / lag;
}

/** What can be said about somebody who spoke. Undefined when nobody did. */
export function reportOf(moments: Moment[]): VoiceReport | undefined {
  const spoken = moments.flatMap(({ loud }, i) => (loud > quiet ? i : []));
  if (spoken.length < pace / 2) return;
  const pitches = moments.flatMap(({ loud, pitch }) => (loud > quiet && pitch ? pitch : [])).sort((a, b) => a - b),
    at = (share: number) => Math.round(pitches[Math.floor((pitches.length - 1) * share)] ?? 0);
  return {
    seconds: (spoken.at(-1)! - spoken[0] + 1) / pace,
    // Half a second without a word is a pause.
    pauses: spoken.filter((moment, i) => i && moment - spoken[i - 1] > pace / 2).length,
    low: at(0.1),
    high: at(0.9),
  };
}

/** Listens until `stop` or for 15 seconds. The sound stays in this function: it is measured, and never kept or sent. */
export async function listen(stop: AbortSignal, onLoud: (loud: number) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true }),
    audio = new AudioContext(),
    moments: Moment[] = [];
  try {
    const ear = new AnalyserNode(audio, { fftSize: 2048 }),
      wave = new Float32Array(ear.fftSize);
    audio.createMediaStreamSource(stream).connect(ear);
    await new Promise<void>((done) => {
      const timer = setInterval(() => {
        ear.getFloatTimeDomainData(wave);
        const loud = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
        moments.push({ loud, pitch: loud > quiet ? pitchOf(wave, audio.sampleRate) : 0 });
        onLoud(Math.min(1, loud * 7));
        if (moments.length >= pace * 15 || stop.aborted) {
          clearInterval(timer);
          done();
        }
      }, 1000 / pace);
    });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    audio.close();
    onLoud(0);
  }
  return reportOf(moments);
}
