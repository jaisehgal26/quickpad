import { ImageResponse } from "next/og";
import { siteConfig } from "@/lib/seo";

export const alt = siteConfig.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: "#ececec",
          padding: 48,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
            background: "#ffffff",
            border: "1px solid #e5e5e5",
            borderRadius: 8,
            padding: 64,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 96,
              height: 96,
              borderRadius: 20,
              background: "#7c3aed",
              color: "#ffffff",
              fontSize: 48,
              fontWeight: 700,
              marginBottom: 24,
            }}
          >
            Q
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 400,
              color: "#262626",
              marginBottom: 16,
            }}
          >
            QuickPad
          </div>
          <div style={{ fontSize: 32, color: "#737373" }}>{siteConfig.tagline}</div>
          <div style={{ fontSize: 22, color: "#a3a3a3", marginTop: 24 }}>
            Free collaborative online notepad — no account required
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
