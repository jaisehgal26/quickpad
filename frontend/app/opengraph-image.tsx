import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/seo";

export const alt = siteConfig.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LINES = 6;

export default async function OpenGraphImage() {
  const icon = await readFile(join(process.cwd(), "public/icon-192.png"), "base64");

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "space-between",
          background: "#371460",
          color: "#ffffff",
          padding: "0 80px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page */}
          <img src={`data:image/png;base64,${icon}`} width={104} height={104} alt="" />
          <div style={{ marginTop: 28, fontSize: 76, lineHeight: 1.1 }}>QuickPad</div>
          <div style={{ fontSize: 32, color: "#ddd0ee", marginTop: 24 }}>{siteConfig.tagline}</div>
          <div style={{ fontSize: 24, color: "#ddd0ee", marginTop: 16 }}>Free, and no account.</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 440 }}>
          <div
            style={{
              display: "flex",
              background: "#cbaa72",
              color: "#2b1d08",
              fontSize: 26,
              padding: "20px 32px",
              borderRadius: "16px 16px 0 0",
            }}
          >
            quickpad / any-name
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              background: "#fffdf9",
              padding: "8px 32px 40px",
              borderRadius: "0 0 10px 10px",
            }}
          >
            {Array.from({ length: LINES }, (_, i) => (
              <div key={i} style={{ height: 52, borderBottom: "2px solid #e9e2f0" }} />
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
