import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const alt = "Wall U-Value Calculator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#0b1020",
          padding: "0 96px",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 32 }}>
          <div
            style={{
              display: "flex",
              width: 64,
              height: 64,
              borderRadius: 12,
              background: "#f8fafc",
              color: "#0b1020",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 34,
              fontWeight: 700,
            }}
          >
            W
          </div>
          <div style={{ fontSize: 30, color: "#94a3b8", letterSpacing: 2 }}>WallU</div>
        </div>
        <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2, lineHeight: 1.1 }}>
          Wall U-Value Calculator
        </div>
        <div style={{ fontSize: 34, color: "#94a3b8", marginTop: 24 }}>
          U-values per ISO 6946, condensation checks per ISO 13788
        </div>
      </div>
    ),
    { ...size }
  );
}
