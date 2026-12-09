import { ImageResponse } from "next/og";

export const dynamic = "force-static";

const SIZE = 180;
const PRIMARY = "#2563eb";
const FOREGROUND = "#ffffff";
const BARS = [0.56, 0.68, 0.56];

/** Apple touch icon, full bleed so iOS can mask it, served as /apple-touch-icon.png. */
export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: PRIMARY,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: SIZE * 0.08 }}>
          {BARS.map((width, index) => (
            <div
              key={index}
              style={{
                width: SIZE * width,
                height: SIZE * 0.13,
                borderRadius: SIZE * 0.035,
                background: FOREGROUND,
                transform: "skewX(-16deg)",
              }}
            />
          ))}
        </div>
      </div>
    ),
    { width: SIZE, height: SIZE }
  );
}
