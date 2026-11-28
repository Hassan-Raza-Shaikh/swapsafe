// Drawn item art for digital goods (no brand logos): gift card, game currency,
// weapon skin, game account, streaming slot, design-tool seat.
import type { DealView } from "@/lib/types";

export type ArtKind = "card" | "coins" | "skin" | "account" | "stream" | "design";

export function artFor(deal: Pick<DealView, "title" | "terms">): { kind: ArtKind; label: string } {
  const t = deal.title.toLowerCase();
  const label = deal.terms.artLabel || "";
  const k = deal.terms.art as ArtKind | undefined;
  if (k) return { kind: k, label };
  if (/uc\b|diamonds|coins|v-?bucks|points/.test(t)) return { kind: "coins", label };
  if (/skin|awp|knife|asiimov|vandal/.test(t)) return { kind: "skin", label };
  if (/netflix|youtube|spotify|premium|family/.test(t)) return { kind: "stream", label };
  if (/canva|figma|adobe|seat|pro\b/.test(t)) return { kind: "design", label };
  if (/account/.test(t)) return { kind: "account", label };
  return { kind: "card", label };
}

const C = (v: string) => `rgb(var(--${v}))`;
const INK = C("ink");

function Art({ kind, label }: { kind: ArtKind; label: string }) {
  switch (kind) {
    case "card":
      return (
        <g>
          <rect x="10" y="26" width="100" height="66" rx="10" fill={C("teal")} stroke={INK} strokeWidth="4" />
          <path d="M10 70 L110 44 L110 60 L10 86 Z" fill={C("blush")} opacity=".9" />
          <rect x="20" y="36" width="20" height="15" rx="3" fill={C("mustard")} stroke={INK} strokeWidth="2.5" />
          <text x="102" y="50" textAnchor="end" fontFamily="var(--font-display), Impact" fontSize="20" fill={C("canvas")}>{label.replace(/^Rs\s*/, "") || "CARD"}</text>
        </g>
      );
    case "coins":
      return (
        <g stroke={INK} strokeWidth="4">
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <ellipse cx="60" cy={84 - i * 16} rx="36" ry="12" fill={C("mustard")} />
              <path d={`M24 ${84 - i * 16} v8 a36 12 0 0 0 72 0 v-8`} fill={C("mustard")} />
            </g>
          ))}
          <ellipse cx="60" cy="52" rx="36" ry="12" fill={C("mustard")} />
          <text x="60" y="57" textAnchor="middle" fontFamily="var(--font-display), Impact" fontSize="17" fill={INK} stroke="none">{label || "COINS"}</text>
        </g>
      );
    case "skin":
      return (
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
          <path d="M8 58 L74 50 L112 46 L112 56 L84 60 L80 70 L66 70 L62 62 L40 64 L30 82 L16 82 L22 64 L8 66 Z" fill={C("blush")} />
          <path d="M30 56 L52 53 M60 52 L74 50" stroke={C("teal")} strokeWidth="5" />
          <rect x="44" y="36" width="26" height="8" rx="3" fill={C("mint")} />
        </g>
      );
    case "account":
      return (
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
          <path d="M60 14 L98 28 V60 C98 84 80 98 60 106 C40 98 22 84 22 60 V28 Z" fill={C("mint")} />
          <path d="M42 50 L60 40 L78 50 M42 64 L60 54 L78 64 M42 78 L60 68 L78 78" fill="none" stroke={C("teal")} strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case "stream":
      return (
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
          <rect x="12" y="24" width="96" height="62" rx="8" fill={C("ink")} />
          <path d="M50 34 L72 47 L50 60 Z" fill={C("tomato")} />
          <path d="M44 98 H76 M60 86 V98" />
          <text x="60" y="80" textAnchor="middle" fontFamily="var(--font-display), Impact" fontSize="13" fill={C("canvas")} stroke="none">{label || "PREMIUM"}</text>
        </g>
      );
    case "design":
      return (
        <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
          <rect x="14" y="20" width="92" height="80" rx="12" fill={C("canvas")} />
          <path d="M60 32 L80 58 L66 86 H54 L40 58 Z" fill={C("teal")} />
          <circle cx="60" cy="60" r="5" fill={C("canvas")} />
          <path d="M60 32 V55" />
        </g>
      );
  }
}

const BG: Record<ArtKind, string> = { card: "mist", coins: "teal", skin: "mustard", account: "blush", stream: "mustard", design: "mint" };

export default function ItemArt({ deal, size = 112 }: { deal: Pick<DealView, "title" | "terms">; size?: number }) {
  const a = artFor(deal);
  return (
    <div className="shrink-0 overflow-hidden rounded-2xl border-[3px] border-ink" style={{ width: size, height: size, background: C(BG[a.kind]) }} aria-hidden="true">
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <Art kind={a.kind} label={a.label} />
      </svg>
    </div>
  );
}
