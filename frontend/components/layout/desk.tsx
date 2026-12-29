import type { ReactNode } from "react";
import Link from "next/link";
import { InstallButton } from "@/components/layout/pwa";
import { ModeToggle } from "@/components/layout/mode-toggle";
import { QuickPadLogo } from "@/components/layout/quickpad-logo";
import { cn } from "@/lib/utils";

/** Every page is a desk with paper on it. */
export function Desk({ children }: { children: ReactNode }) {
  return <div className="desk flex h-dvh flex-col overflow-hidden">{children}</div>;
}

/** The bar above the paper: the logo, then whatever the page needs. */
export function DeskHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl shrink-0 items-center gap-2 px-3 sm:px-6">
      <Link
        href="/"
        className="flex h-9 shrink-0 items-center rounded-field"
        aria-label="QuickPad home"
      >
        <QuickPadLogo compact={!!children} />
      </Link>
      {children ?? (
        <div className="ml-auto flex gap-1">
          <InstallButton />
          <ModeToggle />
        </div>
      )}
    </header>
  );
}

/** One sheet, torn from the pad. It fills a phone and lies on the desk on a larger screen. */
export function Sheet({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col sm:px-6 sm:pb-8">
      <div className="sheets-below flex min-h-0 flex-1 flex-col">
        <div
          data-sheet
          className={cn(
            "paper torn-edge relative flex min-h-0 flex-1 flex-col overflow-clip sm:rounded-b-lg",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

/** A blank sheet while the note is on its way, in the place the note will have. */
export function LoadingSheet() {
  return (
    <Desk>
      <DeskHeader />
      <Sheet>
        <div className="grid flex-1 place-items-center">
          <span className="loading md text-muted" role="status" aria-label="Loading" />
        </div>
      </Sheet>
    </Desk>
  );
}
