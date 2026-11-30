import { ImageResponse } from "next/og";

export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#242720" }}>
      <div style={{ position: "absolute", top: 17, left: 9, width: 22, height: 25,
        border: "3px solid #f1e8cc", transform: "skewY(-12deg)" }} />
      <div style={{ position: "absolute", top: 9, left: 17, width: 22, height: 25,
        border: "3px solid #e89470", background: "#242720", transform: "skewY(-12deg)" }} />
    </div>, size,
  );
}
