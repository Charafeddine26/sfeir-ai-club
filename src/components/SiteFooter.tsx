"use client";

import Link from "next/link";
import { ArrowUpRight, Pulse, TerminalWindow, HardDrive, MagnifyingGlass, Plus } from "@phosphor-icons/react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-fg bg-surface-2 font-mono text-xs text-muted">
      {/* Top Telemetry & Blueprint Grid Header */}
      <div className="mx-auto max-w-7xl border-b border-border-strong px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[10px] uppercase">
          <div className="flex items-center gap-2 text-fg font-bold">
            <span className="flex h-2 w-2 rounded-full bg-accent animate-pulse" />
            <span>SFEIR ARCHIVE GRID // SYS.ONLINE</span>
          </div>
          <div className="flex items-center gap-4 text-faint">
            <span>INDEX: 26 SESSIONS</span>
            <span>|</span>
            <span>FORMAT: HIGH RESOLUTION REPLAY</span>
            <span>|</span>
            <span>STATUS: 100% ACCESSIBLE</span>
          </div>
        </div>
      </div>

      {/* Main Swiss Multi-Column Layout Shell */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 md:grid-cols-12">
        {/* Brand & Mission Statement (5 cols) */}
        <div className="md:col-span-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <div className="border border-fg bg-fg px-2 py-0.5 font-black uppercase text-bg text-xs">
              [ SFEIR ]
            </div>
            <span className="-rotate-1 border border-fg bg-accent px-2 py-0.5 font-display text-xs font-black uppercase text-accent-fg">
              CLUB // ZINE
            </span>
          </div>
          <p className="max-w-md font-sans text-xs text-muted leading-relaxed">
            L'archive vivante et indexée des clubs techniques SFEIR : enregistrements, transcriptions augmentées, cartographie des sujets et fiches intervenants.
          </p>
          <div className="mt-1 flex items-center gap-2 text-[10px] text-faint">
            <span className="rounded border border-border-strong bg-surface px-1.5 py-0.5 font-bold text-fg">
              LICENCE // SFEIR INTERNAL ARCHIVE
            </span>
          </div>
        </div>

        {/* Navigation Index (4 cols) */}
        <div className="md:col-span-4 flex flex-col gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-fg">
            INDEX NAVIGATION //
          </span>
          <ul className="grid grid-cols-2 gap-2 text-xs font-bold">
            <li>
              <Link href="/" className="inline-flex items-center gap-1 hover:text-accent hover:underline">
                <TerminalWindow className="h-3.5 w-3.5 text-accent" />
                <span>01 // ACCUEIL</span>
              </Link>
            </li>
            <li>
              <Link href="/calendar" className="inline-flex items-center gap-1 hover:text-accent hover:underline">
                <HardDrive className="h-3.5 w-3.5 text-accent" />
                <span>02 // CALENDRIER</span>
              </Link>
            </li>
            <li>
              <Link href="/search" className="inline-flex items-center gap-1 hover:text-accent hover:underline">
                <MagnifyingGlass className="h-3.5 w-3.5 text-accent" />
                <span>03 // RECHERCHE</span>
              </Link>
            </li>
            <li>
              <Link href="/ingest" className="inline-flex items-center gap-1 hover:text-accent hover:underline">
                <Plus className="h-3.5 w-3.5 text-accent" />
                <span>+1 UP // INDEXER</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Telemetry Stack Specs (3 cols) */}
        <div className="md:col-span-3 flex flex-col gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-fg">
            SPECIFICATION //
          </span>
          <div className="flex flex-col gap-1 text-[11px] text-muted">
            <div className="flex justify-between border-b border-border/60 pb-1">
              <span>FRAMEWORK</span>
              <span className="font-bold text-fg">NEXT.JS 16</span>
            </div>
            <div className="flex justify-between border-b border-border/60 pb-1">
              <span>STYLING</span>
              <span className="font-bold text-fg">TAILWIND V4</span>
            </div>
            <div className="flex justify-between border-b border-border/60 pb-1">
              <span>DATABASE</span>
              <span className="font-bold text-fg">DRIZZLE ORM</span>
            </div>
            <div className="flex justify-between">
              <span>HOTKEY SEARCH</span>
              <span className="rounded bg-surface px-1 text-[10px] font-bold text-accent border border-border-strong">
                ⌘K
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Blueprint Bar & Copyright */}
      <div className="relative border-t border-border-strong bg-surface px-4 py-3 sm:px-6">
        <span className="absolute top-1 left-2 select-none text-[9px] text-faint">+</span>
        <span className="absolute top-1 right-2 select-none text-[9px] text-faint">+</span>

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row text-[10px] uppercase text-faint">
          <div>
            <span>© 2026 SFEIR ARCHIVE GRID</span>
            <span className="mx-2">|</span>
            <span>BUILT WITH SWISS BRUTALIST PRECISION</span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="https://sfeir.com"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-0.5 text-fg font-bold hover:text-accent"
            >
              <span>SFEIR.COM</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
