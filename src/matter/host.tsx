"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Component, useEffect, useState, type ReactNode } from "react";

import { whenIdle } from "@/lib/when-idle";
import { skipLoader } from "./loading";

const Matter = dynamic(() => import("./matter"), { ssr: false });

/** Without the 3D the page is still complete, so an error in it only takes the 3D away. */
class Optional extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch = skipLoader;
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Loads the 3D code at once on the homepage, where the loader waits for it. On other pages it waits for the text. */
export function MatterHost() {
  const home = usePathname() === "/";
  const [needed, setNeeded] = useState(home);
  if (home && !needed) setNeeded(true);
  useEffect(() => {
    // Whoever leaves before the matter is ready must not take the loader along.
    if (!home) skipLoader();
  }, [home]);
  useEffect(() => (needed ? undefined : whenIdle(() => setNeeded(true))), [needed]);

  return needed ? (
    <Optional>
      <Matter />
    </Optional>
  ) : null;
}
