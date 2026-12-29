"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Component, useState, type ReactNode } from "react";

const Matter = dynamic(() => import("./matter"), { ssr: false });

/** Without the 3D the page is still complete, so an error in it only takes the 3D away. */
class Optional extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Loads the 3D code with the first page that needs it, and keeps it from then on. */
export function MatterHost() {
  const active = usePathname() === "/";
  const [needed, setNeeded] = useState(active);
  if (active && !needed) setNeeded(true);
  return needed ? (
    <Optional>
      <Matter active={active} />
    </Optional>
  ) : null;
}
