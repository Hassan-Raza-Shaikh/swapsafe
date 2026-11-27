"use client";
import { useApp } from "@/lib/app";
import { resetSim } from "@/lib/engine/sim";

export default function SimBanner() {
  const { engine, t, resetProgress } = useApp();
  if (engine.mode !== "sim") return null;
  return (
    <div className="border-b-[3px] border-ink bg-mustard px-4 py-2 text-center text-sm font-bold">
      {t("simBanner")}{" "}
      <button
        className="underline underline-offset-2"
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
