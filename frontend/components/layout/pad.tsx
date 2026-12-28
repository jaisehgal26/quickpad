import type { ReactNode } from "react";

/** The pad: a bound strip with the note's address, and the sheet below it. */
export function Pad({
  binding,
  children,
  torn,
}: {
  binding: ReactNode;
  children: ReactNode;
  torn?: boolean;
}) {
  return (
    <div className="w-full max-w-lg pb-3">
      <div className="binding rounded-t-xl px-5 py-3 sm:px-7">{binding}</div>
      <div className="sheets-below relative">
        <div className="paper perforated absolute inset-0 rounded-b-lg" aria-hidden />
        <div
          className="paper perforated top-sheet relative rounded-b-lg px-5 pt-1 pb-5 sm:px-7 sm:pb-7"
          data-torn={torn || undefined}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
