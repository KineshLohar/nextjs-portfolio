import Link from "next/link";

import { cn } from "@/lib/utils";

const buttonStyle =
  "inline-flex min-h-12 items-center justify-center rounded-full border-2 px-6 py-2 font-semibold transition active:scale-[0.96]";
export const mainButton = cn(buttonStyle, "border-volt bg-volt text-on-volt hover:border-ink hover:bg-ink");
export const secondButton = cn(buttonStyle, "border-input text-ink hover:border-ink");

export function ButtonLink({ second, ...props }: React.ComponentProps<typeof Link> & { second?: boolean }) {
  return <Link {...props} className={cn(second ? secondButton : mainButton, props.className)} />;
}
