"use client";

import { AnimatePresence, motion } from "framer-motion";

import { cn } from "@/lib/format";
import type { ToastItem } from "@/types";

interface ToastStackProps {
  items: ToastItem[];
}

const toneClasses: Record<NonNullable<ToastItem["variant"]>, string> = {
  success: "border-emerald-400/30 bg-emerald-500/10 text-emerald-100",
  error: "border-rose-400/30 bg-rose-500/10 text-rose-100",
  info: "border-cyan-400/30 bg-cyan-500/10 text-cyan-100",
};

export function ToastStack({ items }: ToastStackProps) {
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-3">
      <AnimatePresence>
        {items.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: 24, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.96 }}
            className={cn(
              "pointer-events-auto rounded-2xl border px-4 py-3 shadow-[0_0_35px_rgba(15,23,42,0.55)] backdrop-blur-xl",
              toneClasses[item.variant ?? "info"],
            )}
          >
            <p className="text-sm font-semibold uppercase tracking-[0.22em]">{item.title}</p>
            <p className="mt-1 text-sm opacity-90">{item.description}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
