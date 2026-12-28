import { cn } from "@/lib/utils";

/** `compact` leaves only the mark on a phone, where the bar is full. */
export function QuickPadLogo({ compact }: { compact?: boolean }) {
  return (
    <span className="inline-flex h-full items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- local SVG favicon */}
      <img src="/icon.svg" alt="" width={26} height={26} className="size-6.5 shrink-0" aria-hidden />
      <span className={cn("font-display text-xl leading-none", compact && "max-sm:hidden")}>
        QuickPad
      </span>
    </span>
  );
}
