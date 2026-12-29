"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Component, useEffect, useState, type ReactNode } from "react";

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

/** Loads the 3D code with the first page that needs it, and keeps it from then on. */
export function MatterHost() {
  const active = usePathname() === "/";
  const [needed, setNeeded] = useState(active);
  if (active && !needed) setNeeded(true);
  // Whoever leaves before the matter is ready must not take the loader along.
  useEffect(() => {
    if (!active) skipLoader();
  }, [active]);
  return needed ? (
    <Optional>
      <Matter active={active} />
    </Optional>
  ) : null;
}
