import Link from "next/link";
import { MessagePage } from "@/components/layout/message-page";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <MessagePage
      binding="No address"
      title="Note unavailable"
      description="This note may not exist or is no longer available."
    >
      <Link href="/" className={buttonClass()}>
        Start a new note
      </Link>
    </MessagePage>
  );
}
