"use client";

import { useEffect } from "react";

/** The matter turns to whatever this page is read at. Entries say what they are with data-item. */
export function Follow() {
  useEffect(() => {
    let left = false,
      stop = () => {};
    import("@/matter/play").then(({ follow }) => {
      if (!left) stop = follow();
    });
    return () => {
      left = true;
      stop();
    };
  }, []);
  return null;
}
