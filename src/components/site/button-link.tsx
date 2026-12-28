import Link from "next/link";

import { cn } from "@/lib/utils";

/** One end is round, like the balconies on the building. */
export const buttonStyle =
  "inline-flex min-h-12 items-center justify-center rounded-l-sm rounded-r-full border-2 border-peach-plaster py-2 pr-7 pl-5 font-semibold transition active:scale-[0.96]";
export const mainButton = cn(buttonStyle, "bg-peach-plaster text-night-sea hover:border-lit-window hover:bg-lit-window");
export const secondButton = cn(buttonStyle, "text-peach-plaster hover:bg-peach-plaster hover:text-night-sea");

export function ButtonLink({ second, ...props }: React.ComponentProps<typeof Link> & { second?: boolean }) {
  return <Link {...props} className={cn(second ? secondButton : mainButton, props.className)} />;
}
