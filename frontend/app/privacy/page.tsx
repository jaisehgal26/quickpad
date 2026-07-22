import { StaticPage, Section } from "@/components/layout/static-page";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Privacy Policy — QuickPad",
  description:
    "How QuickPad handles your data, protects your privacy, and keeps your notes secure.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <StaticPage title="Privacy Policy">
      <p className="text-neutral-500">Last updated: July 22, 2026</p>

      <Section title="Overview">
        <p>
          QuickPad is a simple collaborative notepad. We built it so you can write and share
          notes without creating an account. This policy explains what we collect, why we
          collect it, and the choices you have.
        </p>
      </Section>

      <Section title="What we collect">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Note content</strong> — text you write, including titles and collaborative
            edits, stored so your note can be opened and shared via its link.
          </li>
          <li>
            <strong>Access tokens</strong> — management and session tokens stored in your
            browser so you can edit notes you created or unlock password-protected notes.
          </li>
          <li>
            <strong>Basic technical data</strong> — IP address, browser type, and request logs
            used for security, rate limiting, and keeping the service running.
          </li>
          <li>
            <strong>Local browser data</strong> — recent notes and offline edits may be stored in
            your browser&apos;s local storage or IndexedDB on your device.
          </li>
        </ul>
      </Section>

      <Section title="What we do not do">
        <ul className="list-disc space-y-1 pl-5">
          <li>We do not require accounts or collect names, emails, or phone numbers to use QuickPad.</li>
          <li>We do not sell your note content or personal data.</li>
          <li>We do not use your notes to train AI models.</li>
        </ul>
      </Section>

      <Section title="How notes are shared">
        <p>
          Anyone with a note&apos;s link can access it according to the settings you choose
          (editable, read-only, or password-protected). You are responsible for who you share
          links with. Do not put sensitive information in notes unless you understand these
          risks.
        </p>
      </Section>

      <Section title="Data retention">
        <p>
          Notes remain until you delete them, they expire (if you set an expiration), or they are
          removed by burn-after-reading. Deleted and expired notes are permanently removed from
          our database along with related versions and collaboration data.
        </p>
      </Section>

      <Section title="Cookies and local storage">
        <p>
          QuickPad uses browser local storage for management tokens, session tokens, and recent
          notes. Third-party ad providers you add to the site may use their own cookies — see
          their policies for details.
        </p>
      </Section>

      <Section title="Third-party services">
        <p>
          QuickPad is hosted using third-party infrastructure (for example Vercel, Render, Neon,
          and Upstash). These providers process data on our behalf to deliver the service. They
          are bound by their own privacy and security practices.
        </p>
      </Section>

      <Section title="Your choices">
        <ul className="list-disc space-y-1 pl-5">
          <li>Delete a note at any time if you have the management token.</li>
          <li>Use password protection, read-only links, expiration, or burn-after-reading for more control.</li>
          <li>Clear your browser&apos;s local storage to remove tokens and recent notes from your device.</li>
        </ul>
      </Section>

      <Section title="Contact">
        <p>
          Questions about this policy? Email us at{" "}
          <a href="mailto:privacy@jaisehgal.com" className="text-violet-600 hover:underline">
            privacy@jaisehgal.com
          </a>
          .
        </p>
      </Section>
    </StaticPage>
  );
}
