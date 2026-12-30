import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Inside a button, the words are in a span and the icon follows them. globals.css has the rest. */
export const mainButton = "btn btn-main";
export const secondButton = "btn btn-second";

export function ButtonLink({ second, icon: Icon, children, ...props }: React.ComponentProps<typeof Link> & { second?: boolean; icon: LucideIcon }) {
  return (
    <Link {...props} className={cn(second ? secondButton : mainButton, props.className)}>
      <span>{children}</span>
      <Icon aria-hidden />
    </Link>
  );
}
