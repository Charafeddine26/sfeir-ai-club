"use client";

import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-fg bg-surface font-mono text-xs text-muted">
      <div className="relative mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6">
        {/* Tactical Crosshairs */}
        <span className="absolute top-1 left-2 select-none text-[9px] text-faint">+</span>
        <span className="absolute top-1 right-2 select-none text-[9px] text-faint">+</span>

        {/* Brand Stamp */}
        <div className="flex items-center gap-2">
          <div className="border border-fg bg-fg px-2 py-0.5 font-mono text-xs font-black uppercase text-bg">
            [ SFEIR ]
          </div>
          <span className="-rotate-1 border border-fg bg-accent px-1.5 py-0.5 font-display text-[10px] font-black uppercase text-accent-fg">
            CLUB // ZINE
          </span>
          <span className="hidden text-[10px] text-faint sm:inline">| 26 SESSIONS</span>
        </div>

        {/* Essential Navigation Links */}
        <nav className="flex flex-wrap items-center gap-4 text-xs font-bold text-fg">
          <Link href="/" className="hover:text-accent hover:underline">
            <span className="text-accent">01 //</span> ACCUEIL
          </Link>
          <Link href="/calendar" className="hover:text-accent hover:underline">
            <span className="text-accent">02 //</span> CALENDRIER
          </Link>
          <Link href="/search" className="hover:text-accent hover:underline">
            <span className="text-accent">03 //</span> RECHERCHE
          </Link>
          <Link href="/ingest" className="hover:text-accent hover:underline">
            <span className="text-accent">+1 UP //</span> INDEXER
          </Link>
        </nav>

        {/* Copyright & Link */}
        <div className="flex items-center gap-3 text-[10px] uppercase text-faint">
          <span>© 2026 SFEIR</span>
          <a
            href="https://sfeir.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-0.5 font-bold text-fg hover:text-accent"
          >
            <span>SFEIR.COM</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </footer>
  );
}
