import type { ReactNode } from "react";
import { Desk, DeskHeader } from "@/components/layout/desk";
import { Pad } from "@/components/layout/pad";

/** A page that says why there is no note here, written on the pad, with what to do next. */
export function MessagePage({
  binding,
  title,
  description,
  children,
}: {
  binding: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Desk>
      <DeskHeader />
      <main className="grid flex-1 place-items-center overflow-y-auto px-4 py-8">
        <Pad binding={<p className="truncate font-medium">{binding}</p>}>
          <div className="grid gap-3 pt-7">
            <h1 className="font-display text-3xl">{title}</h1>
            <p className="text-muted">{description}</p>
            <div className="mt-4 grid gap-3">{children}</div>
          </div>
        </Pad>
      </main>
    </Desk>
  );
}
