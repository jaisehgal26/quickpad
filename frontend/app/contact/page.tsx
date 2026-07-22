import { StaticPage, Section } from "@/components/layout/static-page";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Contact QuickPad — Get in Touch",
  description: "Contact the QuickPad team for feedback, bug reports, or feature requests.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <StaticPage title="Contact Us">
      <Section title="We'd love to hear from you">
        <p>
          Whether you have a question, found a bug, or want to suggest a feature — send us a
          message and we&apos;ll get back to you as soon as we can.
        </p>
      </Section>

      <Section title="Email">
        <p>
          <a href="mailto:hello@jaisehgal.com" className="text-violet-600 hover:underline">
            hello@jaisehgal.com
          </a>
        </p>
      </Section>

      <Section title="Privacy requests">
        <p>
          For privacy-related inquiries, email{" "}
          <a href="mailto:privacy@jaisehgal.com" className="text-violet-600 hover:underline">
            privacy@jaisehgal.com
          </a>
          .
        </p>
      </Section>

      <Section title="Before you write">
        <p>
          QuickPad does not use accounts, so we cannot look up notes by email. If you lost access
          to a note, we cannot recover management tokens. For password-protected notes, only
          someone with the password can unlock them.
        </p>
      </Section>
    </StaticPage>
  );
}
