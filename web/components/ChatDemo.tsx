"use client";
import { useApp } from "@/lib/app";
import Icon from "./Icon";

/** Tiny illustrated chat: the moment SwapSafe is meant for. */
export default function ChatDemo() {
  const { t, theme } = useApp();
  const msgs =
    theme === "funny"
      ? [
          { me: false, text: "PUBG 6000 UC, sirf 9k. Pehle JazzCash karo, phir code bhejta hoon" },
          { me: true, text: "Bhai advance nahi. Pakka Deal link bhejo." },
          { me: true, link: true },
          { me: false, text: "…acha theek hai" },
        ]
      : [
          { me: false, text: "6000 PUBG UC for 9k. Send JazzCash first, then I send the code" },
          { me: true, text: "No advance. Send me a SwapSafe link." },
          { me: true, link: true },
          { me: false, text: "…ok fine" },
        ];
  return (
    <div className="card card-teal overflow-hidden p-4 sm:p-5">
      <div className="stripes pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full border-[3px] border-ink bg-mustard text-lg"><Icon name="user" size={18} /></span>
          <div>
            <div className="anton text-lg leading-none">Seller from a Discord server</div>
            <div className="text-xs font-semibold opacity-80">any chat app</div>
          </div>
        </div>
        <div className="space-y-2">
          {msgs.map((m, i) => (
            <div key={i} className={`fade-up flex ${m.me ? "justify-end" : ""}`} style={{ animationDelay: `${0.4 + i * 0.35}s` }}>
              {m.link ? (
                <div className="max-w-[85%] rounded-2xl rounded-br-md border-[3px] border-ink bg-canvas p-2 text-ink shadow-hard-sm">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-lg border-2 border-ink bg-blush"><Icon name="shield" size={18} /></span>
                    <div>
                      <div className="anton text-sm leading-none">{t("brand")} escrow</div>
                      <div className="text-[11px] font-bold opacity-70">Money released only when the code works</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className={`max-w-[85%] rounded-2xl border-[3px] border-ink px-3 py-2 text-[14px] font-semibold text-ink ${
                    m.me ? "rounded-br-md bg-blush" : "rounded-bl-md bg-canvas"
                  }`}
                >
                  {m.text}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
