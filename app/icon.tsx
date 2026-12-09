import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

const PRIMARY = "#2563eb";
const FOREGROUND = "#ffffff";

/** Layers mark matching the header logo: three skewed slabs on the brand blue. */
export default function Icon() {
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
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
          {[0.56, 0.68, 0.56].map((width, index) => (
            <div
              key={index}
              style={{
                width: size.width * width,
                height: 64,
                borderRadius: 18,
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
