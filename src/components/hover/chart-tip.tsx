"use client";

import { useState } from "react";

type State = { x: number; y: number; content: React.ReactNode } | null;

/** Um único balão para centenas de células: bem mais leve que um tooltip por marca. */
export function useChartTip() {
  const [tip, setTip] = useState<State>(null);
  const show = (target: HTMLElement, content: React.ReactNode) => {
    const box = target.getBoundingClientRect();
    // Não deixa o balão sair pelas laterais da janela.
    const x = Math.min(Math.max(box.left + box.width / 2, 130), window.innerWidth - 130);
    setTip({ x, y: box.top, content });
  };
  const node = tip && (
    <div
      role="status"
      className="pointer-events-none fixed z-50 w-max max-w-64 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg"
      style={{ left: tip.x, top: tip.y - 8 }}
    >
      {tip.content}
    </div>
  );
  return { show, hide: () => setTip(null), node };
}
