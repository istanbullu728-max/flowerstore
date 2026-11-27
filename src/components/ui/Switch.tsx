"use client";

import { cn } from "@/lib/utils";

export function Switch({
  checked,
  onChange,
  disabled,
  label,
  size = "md",
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
  size?: "sm" | "md";
}) {
  const sm = size === "sm";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative shrink-0 rounded-full transition-colors disabled:opacity-50",
        sm ? "h-6 w-11" : "h-8 w-14",
        checked ? "bg-emerald-500" : "bg-stone-300"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 rounded-full bg-white shadow transition-all",
          sm ? "h-5 w-5" : "h-7 w-7",
          checked ? (sm ? "left-[22px]" : "left-[26px]") : "left-0.5"
        )}
      />
    </button>
  );
}
