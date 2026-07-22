export function AdSlot({ position }: { position: "top" | "bottom" }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4" data-ad-slot={position}>
      <div className="h-[90px] w-full shrink-0" aria-hidden />
    </div>
  );
}
