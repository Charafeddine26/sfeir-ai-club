"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MagnifyingGlass,
  Plus,
  GridFour,
  Rows,
  Play,
  Pause,
  ArrowUpRight,
  BookmarkSimple,
  CalendarCheck,
} from "@phosphor-icons/react";

const NAV_ITEMS = [
  { href: "/", label: "ACCUEIL", cat: "CAT.01", icon: BookmarkSimple },
  { href: "/calendar", label: "CALENDRIER", cat: "CAT.02", icon: CalendarCheck },
  { href: "/search", label: "INDEX & SEARCH", cat: "CAT.03", icon: MagnifyingGlass },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeViewMode, setActiveViewMode] = useState<"zine" | "compact">("zine");

  const tickerText =
    "★ SFEIR ARCHIVE GRID ★ 26 TECHNICAL SESSIONS INDEXED ★ HIGH SCORE: 100% REPLAY ★ FULL TRANSCRIPTS & CODE ★ ";

  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-border-strong bg-bg/95 backdrop-blur-md font-mono">
      {/* Top Swiss Architectural Telemetry Tape Ribbon */}
      <div className="flex h-7 items-center justify-between border-b border-border-strong bg-surface-2 text-[10px] uppercase text-muted">
        {/* Left Grid Coordinates */}
        <div className="flex h-full items-center gap-2 border-r border-border-strong px-3 font-mono font-bold tracking-widest text-fg">
          <span className="h-2 w-2 rounded-full bg-accent animate-ping" />
          <span>GRID // 48.8566 N</span>
        </div>

        {/* Center Marquee Tape with Play/Pause Toggle */}
        <div className="relative flex flex-1 items-center overflow-hidden px-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause marquee ticker" : "Play marquee ticker"}
            className="mr-2 flex items-center gap-1 rounded border border-border-strong bg-surface px-1.5 py-0.2 text-[9px] font-bold text-fg transition-colors hover:border-accent hover:text-accent"
          >
            {isPlaying ? (
              <>
                <Pause weight="bold" className="h-2.5 w-2.5" />
                <span>PAUSE</span>
              </>
            ) : (
              <>
                <Play weight="bold" className="h-2.5 w-2.5" />
                <span>PLAY</span>
              </>
            )}
          </button>

          <div className="overflow-hidden whitespace-nowrap text-faint">
            <div
              className={`flex width-max-content ${
                isPlaying ? "animate-marquee" : ""
              }`}
            >
              <span className="inline-block px-3 tracking-widest">{tickerText}</span>
              <span className="inline-block px-3 tracking-widest">{tickerText}</span>
              <span className="inline-block px-3 tracking-widest">{tickerText}</span>
            </div>
          </div>
        </div>

        {/* Right View Matrix Switcher Dial */}
        <div className="hidden h-full items-center border-l border-border-strong px-3 sm:flex">
          <span className="mr-2 text-[9px] text-faint">DENSITY:</span>
          <div className="flex items-center gap-1 rounded bg-bg p-0.5 border border-border-strong">
            <button
              onClick={() => setActiveViewMode("zine")}
              className={`flex items-center gap-1 rounded px-1.5 py-0.2 text-[9px] font-bold transition-colors ${
                activeViewMode === "zine"
                  ? "bg-accent text-accent-fg"
                  : "text-muted hover:text-fg"
              }`}
            >
              <GridFour className="h-3 w-3" />
              <span>ZINE</span>
            </button>
            <button
              onClick={() => setActiveViewMode("compact")}
              className={`flex items-center gap-1 rounded px-1.5 py-0.2 text-[9px] font-bold transition-colors ${
                activeViewMode === "compact"
                  ? "bg-accent text-accent-fg"
                  : "text-muted hover:text-fg"
              }`}
            >
              <Rows className="h-3 w-3" />
              <span>COMPACT</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Swiss Console Grid */}
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Intersection Crosshairs */}
        <span className="absolute top-1 left-2 select-none text-[10px] text-border-strong font-black">+</span>
        <span className="absolute top-1 right-2 select-none text-[10px] text-border-strong font-black">+</span>
        <span className="absolute bottom-1 left-2 select-none text-[10px] text-border-strong font-black">+</span>
        <span className="absolute bottom-1 right-2 select-none text-[10px] text-border-strong font-black">+</span>

        {/* Brand Stamp */}
        <Link href="/" className="group flex items-center gap-2">
          <div className="flex items-center gap-1 rounded border-2 border-border-strong bg-surface px-2.5 py-1 text-xs font-black uppercase text-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-transform group-hover:scale-105">
            [ SFEIR ]
          </div>
          <div className="-rotate-1 rounded border-2 border-accent bg-accent px-2 py-0.5 font-display text-xs font-black uppercase tracking-wider text-accent-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-transform group-hover:rotate-0">
            INDEX // ZINE
          </div>
        </Link>

        {/* Stamped Archival File Index Nav Tabs */}
        <nav className="flex items-center gap-2 sm:gap-3">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 rounded border-2 px-3 py-1.5 text-xs font-black transition-all ${
                  isActive
                    ? "border-accent bg-accent text-accent-fg shadow-[3px_3px_0px_0px_var(--color-border-strong)] -rotate-1"
                    : "border-border-strong bg-surface text-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)] hover:-rotate-1 hover:border-accent hover:shadow-[3px_3px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                }`}
              >
                <span className="text-[10px] opacity-80">{item.cat}</span>
                <span className="hidden sm:inline">{item.label}</span>
                <Icon weight="bold" className="h-3.5 w-3.5" />
              </Link>
            );
          })}
        </nav>

        {/* Technical Brutalist CTA */}
        <div className="flex items-center gap-2">
          <Link
            href="/ingest"
            className="group relative flex items-center gap-1.5 rounded border-2 border-accent bg-accent px-3.5 py-1.5 text-xs font-black uppercase text-accent-fg shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[3px_3px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <Plus weight="bold" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">INDEXER UN ÉPISODE</span>
            <span className="sm:hidden">INDEXER</span>
            <ArrowUpRight weight="bold" className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </header>
  );
}
