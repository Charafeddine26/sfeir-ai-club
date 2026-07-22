"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  MagnifyingGlass,
  Plus,
  GameController,
  HardDrive,
  TerminalWindow,
  SpeakerHigh,
} from "@phosphor-icons/react";

const NAV_ITEMS = [
  { href: "/", label: "ACCUEIL", code: "01", icon: TerminalWindow },
  { href: "/calendar", label: "CALENDRIER", code: "02", icon: HardDrive },
  { href: "/search", label: "RECHERCHE", code: "03", icon: MagnifyingGlass },
];

export function SiteHeader() {
  const pathname = usePathname();

  const tickerText =
    "★ SFEIR CLUB ARCHIVE ★ 26 SESSIONS INDEXÉES ★ HIGH SCORE: 100% REPLAY ★ ACCÈS DIRECT PAR SUJET ★ INSERT COIN TO PLAY ★ ";

  return (
    <header className="sticky top-0 z-50 w-full border-b-2 border-border-strong bg-stone-950 text-stone-100 shadow-xl">
      {/* Top Arcade Cabinet Marquee & Sound Equalizer Bar */}
      <div className="relative flex items-center justify-between border-b border-stone-800 bg-stone-900/90 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-stone-400 backdrop-blur-sm sm:px-6">
        {/* CRT Micro Scanline Overlay */}
        <div className="crt-scanlines pointer-events-none absolute inset-0 opacity-40" />

        {/* Left: Illuminated Hardware LEDs & Soundwave Equalizer */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-bold text-amber-500">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500 shadow-[0_0_8px_#f59e0b]" />
            </span>
            <span className="tracking-wider">PWR: ON</span>
          </div>

          <span className="hidden text-stone-700 sm:inline">|</span>

          {/* Equalizer Soundwave Bars */}
          <div className="hidden items-end gap-0.5 h-3.5 px-1 py-0.5 bg-stone-950 rounded border border-stone-800 sm:flex">
            <span className="w-0.5 bg-orange-500 rounded-full eq-bar-1" />
            <span className="w-0.5 bg-amber-400 rounded-full eq-bar-2" />
            <span className="w-0.5 bg-orange-500 rounded-full eq-bar-3" />
            <span className="w-0.5 bg-amber-400 rounded-full eq-bar-4" />
            <span className="w-0.5 bg-orange-500 rounded-full eq-bar-5" />
          </div>
        </div>

        {/* Center Marquee Ribbon */}
        <div className="relative z-10 w-1/2 overflow-hidden sm:w-3/5">
          <div className="animate-marquee whitespace-nowrap text-amber-400/90 font-bold">
            <span className="inline-block px-3">{tickerText}</span>
            <span className="inline-block px-3">{tickerText}</span>
          </div>
        </div>

        {/* Right: Arcade Status & Credits */}
        <div className="relative z-10 flex items-center gap-2 font-mono text-[9.5px]">
          <SpeakerHigh className="h-3 w-3 text-stone-400" />
          <span className="hidden text-stone-500 md:inline">AUDIO: 44.1kHz</span>
          <span className="rounded bg-orange-950/80 px-1.5 py-0.5 font-bold text-orange-400 border border-orange-800/60 shadow-[0_0_6px_rgba(249,115,22,0.3)]">
            CREDITS: 26
          </span>
        </div>
      </div>

      {/* Main Arcade Cartridge Bay & Console Header */}
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-3 sm:px-6">
        {/* Tactical Metallic Screws / Corner Detailing */}
        <span className="absolute top-1.5 left-2 select-none font-mono text-[8px] text-stone-600">⨁</span>
        <span className="absolute top-1.5 right-2 select-none font-mono text-[8px] text-stone-600">⨁</span>

        {/* Left: Arcade Brand Box */}
        <Link href="/" className="group flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded border-2 border-orange-500 bg-orange-600 px-2.5 py-1 font-mono text-xs font-black uppercase text-stone-950 shadow-[0_0_12px_rgba(249,115,22,0.4)] transition-transform duration-200 group-hover:scale-105">
            <GameController weight="fill" className="h-4 w-4" />
            <span>[ SFEIR ]</span>
          </div>
          <span className="-rotate-2 rounded bg-amber-400 px-2 py-0.5 font-display text-[10px] font-black uppercase tracking-wider text-stone-950 shadow-sm transition-transform duration-200 group-hover:rotate-0">
            ARCADE // DECK
          </span>
        </Link>

        {/* Center: Physical Cartridge Slot Navigation Tabs */}
        <nav className="flex items-end gap-1.5 sm:gap-2 pt-2">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group relative flex flex-col items-center rounded-t-lg border-x-2 border-t-2 px-3 py-1.5 font-mono text-xs font-bold transition-all duration-200 ${
                  isActive
                    ? "border-orange-500 bg-stone-900 text-orange-400 shadow-[0_-4px_12px_rgba(249,115,22,0.3)] -translate-y-1"
                    : "border-stone-800 bg-stone-950 text-stone-400 hover:-translate-y-0.5 hover:border-stone-600 hover:text-stone-200"
                }`}
              >
                {/* Gold Contact Pin Detailing on Cartridge Top */}
                <div className="mb-1 flex gap-0.5">
                  <span className={`h-1 w-1 rounded-xs ${isActive ? "bg-amber-400 shadow-[0_0_4px_#fbbf24]" : "bg-stone-700"}`} />
                  <span className={`h-1 w-1 rounded-xs ${isActive ? "bg-amber-400 shadow-[0_0_4px_#fbbf24]" : "bg-stone-700"}`} />
                  <span className={`h-1 w-1 rounded-xs ${isActive ? "bg-amber-400 shadow-[0_0_4px_#fbbf24]" : "bg-stone-700"}`} />
                </div>

                <div className="flex items-center gap-1.5">
                  <Icon
                    weight={isActive ? "fill" : "regular"}
                    className={`h-3.5 w-3.5 ${isActive ? "text-orange-400" : "text-stone-500"}`}
                  />
                  <span className="text-[10px] text-amber-500 sm:inline">{item.code} //</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </div>

                {item.href === "/search" && (
                  <span className="mt-0.5 hidden rounded bg-stone-800 px-1 text-[9px] text-stone-400 md:inline">
                    ⌘K
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Arcade Coin Slot +1 UP Button */}
        <div className="flex items-center">
          <Link
            href="/ingest"
            className="group relative flex items-center gap-1.5 rounded-lg border-2 border-orange-500 bg-gradient-to-b from-orange-500 to-orange-700 px-3.5 py-1.5 font-mono text-xs font-black text-stone-950 shadow-[0_3px_0_0_#7c2d12,0_0_12px_rgba(249,115,22,0.3)] transition-all hover:from-orange-400 hover:to-orange-600 active:translate-y-0.5 active:shadow-none"
          >
            <span className="flex items-center gap-0.5 rounded bg-stone-950/30 px-1 py-0.2 text-[9.5px] font-bold text-stone-100">
              <Plus weight="bold" className="h-3 w-3" />
              1 UP
            </span>
            <span className="hidden sm:inline">INDEXER</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
