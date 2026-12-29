import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { calm } from "./device";
import { sound } from "./sound";
import { S } from "./store";

/** Pauses what moves on its own, and turns the sound on. Phones have both in their menu, where they cover nothing. */
export function Switches({ besideAsk }: { besideAsk: boolean }) {
  const [paused, setPaused] = useState(false),
    [loud, setLoud] = useState(false);
  const menu = document.getElementById("menu");
  useEffect(() => {
    S.paused = paused;
    return () => {
      S.paused = false;
    };
  }, [paused]);
  useEffect(() => () => sound(false), []);

  const buttons = (
    <>
      {/* With reduced motion there is nothing to pause. */}
      {!calm && (
        <button type="button" aria-pressed={paused} aria-label="Pause motion" title={paused ? "Play motion" : "Pause motion"} onClick={() => setPaused(!paused)}>
          {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
        </button>
      )}
      <button
        type="button"
        aria-pressed={loud}
        aria-label="Sound"
        title={loud ? "Turn sound off" : "Turn sound on"}
        onClick={() => {
          sound(!loud);
          setLoud(!loud);
        }}
      >
        {loud ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
      </button>
    </>
  );
  return (
    <>
      <div className={`corner ${besideAsk ? "beside-ask" : ""} ${menu ? "max-[820px]:hidden" : ""}`}>
        <div className="switches">{buttons}</div>
      </div>
      {menu && createPortal(<div className="switches py-6 min-[821px]:hidden">{buttons}</div>, menu)}
    </>
  );
}
