"use client";

import { useEffect, useRef } from "react";
import { MagnifyingGlass, Sparkle, Command } from "@phosphor-icons/react";

export function SearchConsole({ initialQuery }: { initialQuery: string }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <form method="get" className="mt-6">
      <div className="group flex items-center gap-3 rounded-xl border-2 border-border-strong bg-surface px-4 py-2.5 shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all focus-within:border-accent focus-within:shadow-[4px_4px_0px_0px_var(--color-accent)] font-mono">
        <MagnifyingGlass weight="bold" className="h-5 w-5 shrink-0 text-faint group-focus-within:text-accent" />
        <input
          ref={inputRef}
          type="search"
          name="q"
          defaultValue={initialQuery}
          placeholder="Rechercher par sujet, intervenant, titre, technologie..."
          className="w-full bg-transparent text-sm font-sans text-fg placeholder:text-faint outline-none"
        />
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden items-center gap-0.5 rounded border border-border-strong bg-surface-2 px-1.5 py-0.5 text-[10px] font-bold text-faint sm:flex">
            <Command className="h-3 w-3" />
            <span>K</span>
          </span>
          <button
            type="submit"
            className="btn-accent h-8 px-3.5 text-xs font-bold uppercase"
          >
            Chercher
          </button>
        </div>
      </div>
    </form>
  );
}
