import { cn } from "@/lib/utils";

export function QuickPadLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-full items-center gap-2", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local SVG favicon */}
      <img
        src="/icon.svg"
        alt=""
        width={24}
        height={24}
        className="h-6 w-6 shrink-0"
        aria-hidden
      />
      <span className="text-base font-semibold leading-none tracking-tight">
        <span className="text-neutral-800">Quick</span>
        <span className="text-violet-600">Pad</span>
      </span>
    </span>
  );
}
