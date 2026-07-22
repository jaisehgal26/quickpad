import { AdSlot } from "@/components/layout/ad-slot";
import { SiteFooter } from "@/components/layout/site-footer";

export function NotepadShell({
  children,
  showSiteFooter = true,
}: {
  children: React.ReactNode;
  showSiteFooter?: boolean;
}) {
  return (
    <div className="min-h-screen bg-[#ececec]">
      <AdSlot position="top" />
      <div className="mx-auto w-full max-w-4xl px-3">
        <div className="flex min-h-[calc(100vh-280px)] flex-col border border-neutral-200 bg-white shadow-sm">
          {children}
        </div>
      </div>
      {showSiteFooter && <SiteFooter />}
      <AdSlot position="bottom" />
    </div>
  );
}
