import { ImageResponse } from "next/og";

export const dynamic = "force-static";

/** 1200x630 link preview, served as /og.png so the file keeps an image extension. */
export function GET() {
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
              background: "#2563eb",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
              {[0.56, 0.68, 0.56].map((width, index) => (
                <div
                  key={index}
                  style={{
                    width: 64 * width,
                    height: 64 * 0.13,
                    borderRadius: 64 * 0.035,
                    background: "#ffffff",
                    transform: "skewX(-16deg)",
                  }}
                />
              ))}
            </div>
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
    { width: 1200, height: 630 }
  );
}
