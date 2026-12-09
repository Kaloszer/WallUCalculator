import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const PRIMARY = "#2563eb";
const FOREGROUND = "#ffffff";

/** Apple touch icon: the same layers mark, full bleed so iOS can mask it. */
export default function AppleIcon() {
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
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 9 }}>
          {[0.56, 0.68, 0.56].map((width, index) => (
            <div
              key={index}
              style={{
                width: size.width * width,
                height: 23,
                borderRadius: 7,
                background: FOREGROUND,
                transform: "skewX(-16deg)",
              }}
            />
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
