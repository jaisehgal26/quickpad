import { StaticPage, Section } from "@/components/layout/static-page";
import { createPageMetadata } from "@/lib/seo";
import Link from "next/link";

export const metadata = createPageMetadata({
  title: "About QuickPad — Free Collaborative Online Notepad",
  description:
    "Learn about QuickPad — a fast, private collaborative notepad for real-time writing and sharing with a link.",
  path: "/about",
  keywords: ["about quickpad", "collaborative notepad app"],
});

export default function AboutPage() {
  return (
    <StaticPage title="About Us">
      <Section title="What is QuickPad?">
        <p>
          QuickPad is a fast, privacy-minded collaborative notepad. Create a note in one click,
          share it with a link, and write together in real time — no account required.
        </p>
      </Section>

      <Section title="Why we built it">
        <p>
          Most note apps ask you to sign up before you can do anything. QuickPad is the opposite:
          open the page, start writing, share the URL. We added the controls people actually need
          — passwords, read-only links, expiration, burn-after-reading, and version history —
          without the clutter.
        </p>
      </Section>

      <Section title="How it works">
        <ul className="list-disc space-y-1 pl-5">
          <li>Create a note instantly or pick a custom URL</li>
          <li>Edit in your browser with live collaboration</li>
          <li>Share an editable or read-only link with anyone</li>
          <li>Optionally protect notes with a password or auto-delete them</li>
        </ul>
      </Section>

      <Section title="Privacy first">
        <p>
          We don&apos;t require accounts. Notes are accessible only to people with the link (and
          password, if set). We don&apos;t sell your data. Read our{" "}
          <Link href="/privacy" className="text-violet-600 hover:underline">
            Privacy Policy
          </Link>{" "}
          for details.
        </p>
      </Section>

      <Section title="Who runs QuickPad">
        <p>
          QuickPad is built and maintained by{" "}
          <a href="https://jaisehgal.com" className="text-violet-600 hover:underline">
            Jai Sehgal
          </a>
          . It&apos;s a personal project focused on simplicity and useful defaults — not ads in
          your face, not a bloated workspace, just a clean place to write.
        </p>
      </Section>

      <Section title="Get in touch">
        <p>
          Feedback, bugs, or questions? Visit our{" "}
          <Link href="/contact" className="text-violet-600 hover:underline">
            Contact
          </Link>{" "}
          page or email{" "}
          <a href="mailto:hello@jaisehgal.com" className="text-violet-600 hover:underline">
            hello@jaisehgal.com
          </a>
          .
        </p>
      </Section>
    </StaticPage>
  );
}
