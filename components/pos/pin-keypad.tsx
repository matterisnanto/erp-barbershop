"use client";

import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface PinKeypadProps {
  value: string;
  onChange: (value: string) => void;
  /** Fired automatically once the sixth digit is entered. */
  onSubmit: (value: string) => void;
  disabled?: boolean;
  label?: string;
  accent?: "cyan" | "amber";
}

const PIN_LENGTH = 6;

const KEYPAD: (string | "clear" | "back")[] = [
  "1", "2", "3",
  "4", "5", "6",
  "7", "8", "9",
  "clear", "0", "back",
];

/** Shared 6-digit keypad used by every PIN gate (login, manager override). */
export function PinKeypad({
  value,
  onChange,
  onSubmit,
  disabled = false,
  label = `PIN ${PIN_LENGTH} Digit`,
  accent = "cyan",
}: PinKeypadProps) {
  function appendDigit(digit: string) {
    if (disabled || value.length >= PIN_LENGTH) return;

    const nextValue = `${value}${digit}`;
    onChange(nextValue);

    if (nextValue.length === PIN_LENGTH) {
      onSubmit(nextValue);
    }
  }

  // Physical keyboard support for tablets with a keyboard case.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (document.activeElement instanceof HTMLInputElement) return;
      if (document.activeElement instanceof HTMLTextAreaElement) return;

      if (/^[0-9]$/.test(event.key)) {
        appendDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        onChange(value.slice(0, -1));
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const filledClass =
    accent === "amber"
      ? "border-amber-400/70 bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.55)]"
      : "border-cyan-400/60 bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.6)]";

  return (
    <div className="space-y-3">
      <Label>{label}</Label>

      <div className="flex justify-center gap-2.5">
        {Array.from({ length: PIN_LENGTH }).map((_, index) => (
          <span
            key={index}
            className={cn(
              "h-3.5 w-3.5 rounded-full border transition-all duration-200",
              index < value.length
                ? filledClass
                : "border-white/30 bg-white/10 dark:border-white/20",
            )}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {KEYPAD.map((key) => {
          if (key === "clear") {
            return (
              <button
                key="clear"
                type="button"
                onClick={() => onChange("")}
                className="glass-button h-12 text-xs font-semibold text-slate-900 dark:text-white"
              >
                CLEAR
              </button>
            );
          }

          if (key === "back") {
            return (
              <button
                key="back"
                type="button"
                aria-label="Hapus digit"
                onClick={() => onChange(value.slice(0, -1))}
                className="glass-button grid h-12 place-items-center"
              >
                <ArrowLeft className="h-4 w-4 text-slate-900 dark:text-white" />
              </button>
            );
          }

          return (
            <button
              key={key}
              type="button"
              onClick={() => appendDigit(key)}
              disabled={disabled}
              className="glass-button h-12 text-base font-semibold text-slate-900 disabled:opacity-50 dark:text-white"
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
