import Link from "next/link";

const links = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Contact Us", href: "/contact" },
  { label: "About Us", href: "/about" },
];

export function SiteFooter() {
  return (
    <footer className="py-4 text-center text-sm text-neutral-500">
      {links.map((link, index) => (
        <span key={link.label}>
          {index > 0 && <span className="mx-2 text-neutral-300">-</span>}
          <Link href={link.href} className="hover:text-neutral-700 hover:underline">
            {link.label}
          </Link>
        </span>
      ))}
    </footer>
  );
}
