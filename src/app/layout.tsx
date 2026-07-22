import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Club Archive · SFEIR",
  description:
    "L'archive vivante des clubs techniques SFEIR : épisodes, intervenants, sujets.",
};

function SiteHeader() {
  const tickerText = "★ SFEIR CLUB ARCHIVE ★ 26 SESSIONS INDEXÉES ★ HIGH SCORE: 100% REPLAY ★ ACCÈS DIRECT PAR SUJET ★ "

  return (
    <header className="sticky top-0 z-50 border-b border-border-strong bg-bg/90 backdrop-blur-md">
      {/* Arcade Marquee Ticker Tape Ribbon */}
      <div className="overflow-hidden border-b border-border/80 bg-surface-2 py-1 text-[10px] font-mono uppercase tracking-widest text-muted">
        <div className="animate-marquee whitespace-nowrap">
          <span className="inline-block px-4">{tickerText}</span>
          <span className="inline-block px-4">{tickerText}</span>
          <span className="inline-block px-4">{tickerText}</span>
          <span className="inline-block px-4">{tickerText}</span>
        </div>
      </div>

      {/* Main Brutalist Nav Console */}
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        {/* Decorative corner crosshair ticks */}
        <span className="absolute left-2 top-1 font-mono text-[10px] text-faint select-none">+</span>
        <span className="absolute right-2 top-1 font-mono text-[10px] text-faint select-none">+</span>

        {/* Collage Brand Mark */}
        <Link href="/" className="group flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded border border-fg bg-fg px-2 py-0.5 font-mono text-xs font-black uppercase text-bg transition-transform group-hover:scale-105">
            [ SFEIR ]
          </div>
          <span className="-rotate-2 rounded bg-accent px-2 py-0.5 font-display text-xs font-black uppercase tracking-wider text-accent-fg shadow-sm transition-transform group-hover:rotate-0">
            CLUB // ZINE
          </span>
        </Link>

        {/* Arcade & Zine Navigation Badges */}
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link href="/" className="zine-nav-link">
            <span className="text-accent">01 //</span>
            <span className="hidden sm:inline">ACCUEIL</span>
          </Link>

          <Link href="/calendar" className="zine-nav-link">
            <span className="text-accent">02 //</span>
            <span>CALENDRIER</span>
          </Link>

          <Link href="/search" className="zine-nav-link">
            <span className="text-accent">&gt;</span>
            <span>RECHERCHE</span>
            <span className="hidden rounded bg-surface-2 px-1 text-[10px] text-faint sm:inline">⌘K</span>
          </Link>

          {/* "+1 UP" Retro Arcade CTA */}
          <Link href="/ingest" className="arcade-cta ml-1">
            <span className="rounded bg-black/20 px-1 text-[10px] text-accent-fg">+1 UP</span>
            <span>INDEXER</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-fg">
        <SiteHeader />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
