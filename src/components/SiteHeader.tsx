"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { MagnifyingGlass, Plus, Pulse, HardDrive, TerminalWindow } from "@phosphor-icons/react";

const NAV_ITEMS = [
  { href: "/", label: "ACCUEIL", code: "01", icon: TerminalWindow },
  { href: "/calendar", label: "CALENDRIER", code: "02", icon: HardDrive },
  { href: "/search", label: "RECHERCHE", code: "03", icon: MagnifyingGlass },
];

export function SiteHeader() {
  const pathname = usePathname();

  const tickerText =
    "★ SFEIR CLUB ARCHIVE ★ 26 SESSIONS INDEXÉES ★ HIGH SCORE: 100% REPLAY ★ ACCÈS DIRECT PAR SUJET ★ SYSTEM STATUS: OPTIMAL ★ ";

  return (
    <header className="sticky top-0 z-50 w-full px-3 pt-2.5 pb-1 sm:px-6 sm:pt-4">
      {/* Floating Split-HUD Capsule Container */}
      <div className="mx-auto max-w-6xl">
        {/* Top Micro Telemetry Marquee Ribbon */}
        <div className="mb-1.5 flex items-center justify-between overflow-hidden rounded-t-lg border-x border-t border-border-strong/40 bg-surface-2/90 px-3 py-0.5 font-mono text-[9.5px] uppercase tracking-widest text-muted backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-accent">
              <Pulse weight="fill" className="h-2.5 w-2.5 animate-pulse" />
              <span>SYS.ONLINE</span>
            </span>
            <span className="hidden text-faint sm:inline">|</span>
            <span className="hidden text-faint sm:inline">NODES: 26 SESSIONS</span>
          </div>

          <div className="w-1/2 overflow-hidden sm:w-2/3">
            <div className="animate-marquee whitespace-nowrap">
              <span className="inline-block px-2">{tickerText}</span>
              <span className="inline-block px-2">{tickerText}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-[9px] text-faint">
            <span className="hidden md:inline">[LATENCY: 12ms]</span>
            <span className="rounded bg-accent/15 px-1 py-0.2 text-[8.5px] font-bold text-accent-text">v2.6</span>
          </div>
        </div>

        {/* Main Kinetic Floating Island HUD Bar */}
        <nav className="relative flex h-14 items-center justify-between rounded-xl border border-border-strong bg-surface/90 px-3 py-1.5 shadow-lg shadow-black/5 backdrop-blur-xl transition-all duration-300 dark:border-stone-800 dark:bg-stone-900/90 dark:shadow-stone-950/40 sm:px-4">
          {/* Tactical Crosshair Corner Marks */}
          <span className="absolute top-1 left-1.5 select-none font-mono text-[9px] text-faint/60">+</span>
          <span className="absolute top-1 right-1.5 select-none font-mono text-[9px] text-faint/60">+</span>
          <span className="absolute bottom-1 left-1.5 select-none font-mono text-[9px] text-faint/60">+</span>
          <span className="absolute bottom-1 right-1.5 select-none font-mono text-[9px] text-faint/60">+</span>

          {/* Left Brand Mark Capsule */}
          <Link href="/" className="group relative flex items-center gap-2 pl-1.5">
            <div className="flex items-center gap-1 rounded bg-fg px-2 py-1 font-mono text-[11px] font-black uppercase text-bg transition-transform duration-200 group-hover:scale-105">
              [ SFEIR ]
            </div>
            <span className="hidden -rotate-2 rounded bg-accent px-1.5 py-0.5 font-display text-[10px] font-black uppercase tracking-wider text-accent-fg shadow-sm transition-transform duration-200 group-hover:rotate-0 sm:inline-block">
              CLUB // ZINE
            </span>
          </Link>

          {/* Center Dynamic Kinetic Pill Navigation Links */}
          <div className="relative flex items-center gap-1 rounded-lg border border-border/60 bg-surface-2/60 p-1 backdrop-blur-sm dark:border-stone-800/80 dark:bg-stone-950/60">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-xs font-bold transition-colors duration-150 ${
                    isActive ? "text-fg" : "text-muted hover:text-fg"
                  }`}
                >
                  {/* Kinetic Sliding Pill Indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="hud-active-pill"
                      className="absolute inset-0 rounded-md border border-accent/40 bg-surface shadow-xs dark:bg-stone-800"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}

                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon
                      weight={isActive ? "bold" : "regular"}
                      className={`h-3.5 w-3.5 ${isActive ? "text-accent" : "text-faint"}`}
                    />
                    <span className="text-[10px] text-accent sm:inline">{item.code} //</span>
                    <span className="hidden sm:inline">{item.label}</span>
                  </span>

                  {item.href === "/search" && (
                    <span className="relative z-10 ml-0.5 hidden rounded bg-surface-2 px-1 py-0.2 font-mono text-[9px] text-faint border border-border-strong/50 md:inline">
                      ⌘K
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right Action CTA: Arcade +1 UP */}
          <div className="flex items-center gap-2 pr-1.5">
            <Link
              href="/ingest"
              className="arcade-cta flex items-center gap-1.5 px-3 py-1 font-mono text-xs font-bold"
            >
              <span className="flex items-center gap-0.5 rounded bg-black/25 px-1 py-0.2 text-[9px] text-accent-fg">
                <Plus weight="bold" className="h-2.5 w-2.5" />
                1 UP
              </span>
              <span className="hidden sm:inline">INDEXER</span>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
