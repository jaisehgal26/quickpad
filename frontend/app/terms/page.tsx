import { StaticPage, Section } from "@/components/layout/static-page";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Terms of Service — QuickPad",
  description: "Terms and conditions for using QuickPad collaborative notepad.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <StaticPage title="Terms of Service">
      <p className="text-neutral-500">Last updated: July 22, 2026</p>

      <Section title="Agreement">
        <p>
          By using QuickPad at{" "}
          <a href="https://quickpad.jaisehgal.com" className="text-violet-600 hover:underline">
            quickpad.jaisehgal.com
          </a>
          , you agree to these terms. If you do not agree, please do not use the service.
        </p>
      </Section>

      <Section title="The service">
        <p>
          QuickPad lets you create, edit, and share notes through unique links. Features may
          include real-time collaboration, password protection, read-only sharing, version
          history, expiration, and burn-after-reading. We may update or discontinue features
          at any time.
        </p>
      </Section>

      <Section title="No accounts">
        <p>
          QuickPad does not use traditional user accounts. Access to edit a note is controlled
          by a management token issued when the note is created. Keep this token safe — anyone
          with it can manage the note. We cannot recover lost management tokens.
        </p>
      </Section>

      <Section title="Acceptable use">
        <p>You agree not to use QuickPad to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Post illegal, harmful, abusive, or infringing content</li>
          <li>Attempt to access notes you do not have permission to view</li>
          <li>Overload, disrupt, or probe the service (including automated scraping or abuse)</li>
          <li>Distribute malware, spam, or phishing material</li>
        </ul>
        <p>
          We may remove content or block access that violates these rules or poses a risk to the
          service or other users.
        </p>
      </Section>

      <Section title="Your content">
        <p>
          You retain ownership of the content you write. By using QuickPad, you grant us a
          limited license to store, process, and transmit your content solely to operate the
          service (for example saving notes, syncing collaborators, and generating share links).
        </p>
        <p>
          You are responsible for your content and for complying with applicable laws. Do not
          store confidential, regulated, or highly sensitive data unless you accept the risks of
          link-based sharing.
        </p>
      </Section>

      <Section title="Availability">
        <p>
          QuickPad is provided on a free, best-effort basis. We do not guarantee uninterrupted
          availability, real-time sync at all times, or permanent storage. Back up important
          content elsewhere. Scheduled maintenance, infrastructure limits, or outages may affect
          access.
        </p>
      </Section>

      <Section title="Disclaimer">
        <p>
          QuickPad is provided &quot;as is&quot; without warranties of any kind, express or implied.
          We disclaim warranties of merchantability, fitness for a particular purpose, and
          non-infringement to the fullest extent permitted by law.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the maximum extent permitted by law, QuickPad and its operators will not be liable for
          any indirect, incidental, special, consequential, or punitive damages, or for loss of
          data, profits, or goodwill arising from your use of the service.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          We may update these terms from time to time. Continued use after changes are posted
          constitutes acceptance of the updated terms.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about these terms? Email{" "}
          <a href="mailto:legal@jaisehgal.com" className="text-violet-600 hover:underline">
            legal@jaisehgal.com
          </a>
          .
        </p>
      </Section>
    </StaticPage>
  );
}
