import type { Metadata } from "next";

export const siteConfig = {
  name: "QuickPad",
  shortName: "QuickPad",
  tagline: "Write together. Share with a link.",
  title: "QuickPad — Free Collaborative Online Notepad",
  description:
    "Create and share notes instantly with QuickPad. A fast, private collaborative online notepad with real-time editing, password protection, and no account required.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "https://quickpad.jaisehgal.com",
  locale: "en_US",
  creator: "Jai Sehgal",
  creatorUrl: "https://jaisehgal.com",
  keywords: [
    "collaborative notepad",
    "online notepad",
    "share notes with link",
    "real-time collaboration",
    "free notepad",
    "no account notepad",
    "private notes",
    "markdown notepad",
    "quick notes",
    "shared writing",
  ],
  twitterHandle: "@jaisehgal",
} as const;

type PageMetadataOptions = {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  noIndex?: boolean;
};

export function createPageMetadata({
  title,
  description,
  path = "",
  keywords = [],
  noIndex = false,
}: PageMetadataOptions): Metadata {
  const canonicalPath = path || "/";
  const url = `${siteConfig.url}${canonicalPath}`;

  return {
    title: { absolute: title },
    description,
    keywords: [...siteConfig.keywords, ...keywords],
    alternates: { canonical: url },
    robots: noIndex
      ? { index: false, follow: false, nocache: true }
      : { index: true, follow: true },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url,
      siteName: siteConfig.name,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: siteConfig.twitterHandle,
    },
  };
}

export const defaultMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.creator, url: siteConfig.creatorUrl }],
  creator: siteConfig.creator,
  publisher: siteConfig.creator,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: siteConfig.url,
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    creator: siteConfig.twitterHandle,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  category: "productivity",
};

export const indexableRoutes = ["/", "/about", "/contact", "/privacy", "/terms"] as const;

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteConfig.url}/#website`,
        url: siteConfig.url,
        name: siteConfig.name,
        description: siteConfig.description,
        inLanguage: "en-US",
        publisher: { "@id": `${siteConfig.url}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${siteConfig.url}/#organization`,
        name: siteConfig.name,
        url: siteConfig.url,
        logo: `${siteConfig.url}/icon.svg`,
        founder: {
          "@type": "Person",
          name: siteConfig.creator,
          url: siteConfig.creatorUrl,
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${siteConfig.url}/#app`,
        name: siteConfig.name,
        url: siteConfig.url,
        description: siteConfig.description,
        applicationCategory: "ProductivityApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        featureList: [
          "Real-time collaborative editing",
          "Share notes with a link",
          "Password protection",
          "Read-only sharing",
          "Markdown preview",
          "Version history",
          "No account required",
        ],
      },
    ],
  };
}
