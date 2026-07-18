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
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-md bg-accent font-display text-sm font-bold text-accent-fg">
            C
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-fg">
            SfeirClub<span className="text-accent">Archive</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className="rounded-md px-3 py-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            Accueil
          </Link>
          <Link
            href="/search"
            className="rounded-md px-3 py-1.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            Recherche
          </Link>
          <Link
            href="/ingest"
            className="btn-accent ml-1 px-3.5 py-1.5 text-sm"
          >
            Ajouter un épisode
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
