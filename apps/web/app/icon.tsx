import { ImageResponse } from "next/og";

export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#142830",
      alignItems: "center", justifyContent: "center", borderRadius: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32,
        height: 32, border: "3px solid #8ed9c4", borderRadius: 20 }}>
        <div style={{ width: 18, height: 18, borderRadius: 12, background: "#8ed9c4" }} />
      </div>
    </div>, size,
  );
}
