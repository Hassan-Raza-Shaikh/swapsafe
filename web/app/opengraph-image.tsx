import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "SwapSafe: buy gift cards, game items and accounts from strangers without getting scammed";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG() {
  const anton = await fetch(new URL("./anton.woff", import.meta.url)).then((r) => r.arrayBuffer());
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#efe1db", padding: 64, fontFamily: "Anton" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 84, height: 84, borderRadius: 24, background: "#007d91", border: "6px solid #004250", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 48 }}><svg width="52" height="52" viewBox="0 0 24 24"><path d="M12 2l8 3.2v6.6c0 5.3-3.4 9-8 10.2-4.6-1.2-8-4.9-8-10.2V5.2L12 2z" fill="#ffd6de" stroke="#004250" stroke-width="2"/><path d="M8 12l3 3 5-6" fill="none" stroke="#004250" stroke-width="2.4" stroke-linecap="round"/></svg></div>
          <div style={{ fontSize: 56, color: "#004250", letterSpacing: -1 }}>SWAPSAFE</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 92, color: "#004250", lineHeight: 0.95 }}>BUYING CODES FROM A STRANGER?</div>
          <div style={{ fontSize: 104, color: "#007d91", lineHeight: 0.95, textShadow: "6px 6px 0 #ffd6de" }}>SWAPSAFE IT.</div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {["Money locked in escrow", "AI scam check", "Delivery sealed on-chain", "Random jury"].map((x, i) => (
            <div key={x} style={{ display: "flex", padding: "12px 24px", borderRadius: 999, border: "5px solid #004250", background: ["#ffd6de", "#ffc857", "#b7e4cc", "#ffd6de"][i], fontSize: 24, color: "#004250", boxShadow: "6px 6px 0 #004250" }}>{x}</div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Anton", data: anton, weight: 400, style: "normal" }] },
  );
}
