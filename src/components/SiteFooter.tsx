"use client";

import { ArrowUpRight } from "@phosphor-icons/react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-fg bg-surface-2 font-mono text-xs text-muted">
      <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-5 sm:flex-row sm:px-6">
        {/* Decorative corner crosshair ticks */}
        <span className="absolute top-1 left-2 select-none text-[9px] text-faint/60">+</span>
        <span className="absolute top-1 right-2 select-none text-[9px] text-faint/60">+</span>

        {/* Left: Compact Brand & System Status */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="border border-fg bg-fg px-1.5 py-0.5 text-[10px] font-black uppercase text-bg">
              [ SFEIR ]
            </span>
            <span className="-rotate-1 border border-fg bg-accent px-1.5 py-0.5 font-display text-[10px] font-black uppercase text-accent-fg">
              CLUB // ZINE
            </span>
          </div>

          <span className="hidden text-faint sm:inline">•</span>

          <div className="flex items-center gap-1.5 text-[10px] text-muted">
            <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
            <span className="font-bold text-fg">26 SESSIONS INDEXÉES</span>
          </div>
        </div>

        {/* Right: Copyright & External Link */}
        <div className="flex items-center gap-4 text-[10px] uppercase text-faint">
          <span>© 2026 SFEIR ARCHIVE</span>
          <span className="text-border-strong">•</span>
          <a
            href="https://sfeir.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-0.5 font-bold text-fg transition-colors hover:text-accent"
          >
            <span>SFEIR.COM</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </footer>
  );
}
