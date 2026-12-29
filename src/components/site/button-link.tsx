import Link from "next/link";

import { cn } from "@/lib/utils";

const buttonStyle =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full px-6.5 pt-1 text-[1.0625rem] leading-none font-[650] transition active:scale-95";
export const mainButton = cn(buttonStyle, "bg-volt text-on-volt hover:bg-[#e2ff7a]");
export const secondButton = cn(buttonStyle, "bg-glass/80 text-ink hover:bg-[#45454b]");

export function ButtonLink({ second, ...props }: React.ComponentProps<typeof Link> & { second?: boolean }) {
  return <Link {...props} className={cn(second ? secondButton : mainButton, props.className)} />;
}
