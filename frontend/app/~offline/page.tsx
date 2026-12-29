import { OfflinePage } from "@/components/notes/offline-page";
import { createPageMetadata } from "@/lib/seo";

/** The service worker shows this page at any address when there is no connection. */
export const metadata = createPageMetadata({
  title: "QuickPad",
  description: "QuickPad without a connection.",
  path: "/~offline",
  noIndex: true,
});

export default function Page() {
  return <OfflinePage />;
}
