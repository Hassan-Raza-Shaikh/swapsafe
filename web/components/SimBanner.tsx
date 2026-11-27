"use client";
import { useApp } from "@/lib/app";
import { resetSim } from "@/lib/engine/sim";

export default function SimBanner() {
  const { engine, t, resetProgress } = useApp();
  if (engine.mode !== "sim") return null;
  return (
    <div className="border-b border-warn/30 bg-warn/10 px-4 py-2 text-center text-sm text-warn">
      {t("simBanner")}{" "}
      <button
        className="underline"
        onClick={() => {
          resetSim();
          resetProgress();
          location.href = "/";
        }}
      >
        Reset demo
      </button>
    </div>
  );
}
