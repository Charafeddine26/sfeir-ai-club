"use client";

import { useState } from "react";
import { Play, Pause, MagnifyingGlass, Clock, SpeakerHigh, Copy, Check } from "@phosphor-icons/react";

interface TranscriptSegment {
  timestamp: string;
  timeSeconds: number;
  speaker?: string;
  text: string;
}

function parseTranscript(raw?: string | null): TranscriptSegment[] {
  if (!raw || !raw.trim()) return [];

  const lines = raw.split("\n").filter((l) => l.trim().length > 0);
  const segments: TranscriptSegment[] = [];

  const timestampRegex = /\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*(?:([^:]+):)?\s*(.*)/;

  lines.forEach((line, index) => {
    const match = line.match(timestampRegex);
    if (match) {
      const timeStr = match[1];
      const speaker = match[2]?.trim();
      const text = match[3]?.trim() || line;

      // convert hh:mm:ss to seconds
      const parts = timeStr.split(":").map(Number);
      let seconds = 0;
      if (parts.length === 3) seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
      else if (parts.length === 2) seconds = parts[0] * 60 + parts[1];

      segments.push({
        timestamp: timeStr,
        timeSeconds: seconds,
        speaker: speaker || undefined,
        text,
      });
    } else {
      // fallback without timestamp
      segments.push({
        timestamp: `00:${String(index * 15).padStart(2, "0")}`,
        timeSeconds: index * 15,
        text: line.trim(),
      });
    }
  });

  return segments;
}

export function TranscriptPlayer({ rawTranscript }: { rawTranscript?: string | null }) {
  const segments = parseTranscript(rawTranscript);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const filteredSegments = segments.filter((s) =>
    s.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.speaker && s.speaker.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleCopyTranscript = () => {
    if (!rawTranscript) return;
    navigator.clipboard.writeText(rawTranscript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (segments.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-8 text-center font-mono">
        <Clock className="mx-auto h-8 w-8 text-faint" />
        <p className="mt-2 text-xs font-bold text-fg uppercase">Aucune transcription indexée</p>
        <p className="mt-1 text-[11px] text-muted">
          Les notes d'épisodes et les points clés sont disponibles ci-dessous.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border-2 border-border-strong bg-surface p-5 shadow-[4px_4px_0px_0px_var(--color-border-strong)] font-mono">
      {/* Studio Reel & Equalizer Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-border-strong pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            aria-label={isPlaying ? "Pause audio stream" : "Play audio stream"}
            className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-accent bg-accent text-accent-fg shadow-[2px_2px_0px_0px_var(--color-border-strong)] transition-all hover:bg-accent-hover active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            {isPlaying ? <Pause weight="bold" className="h-5 w-5" /> : <Play weight="bold" className="h-5 w-5 ml-0.5" />}
          </button>

          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-fg">
              <span>AUDIO STUDIO REPLAY</span>
              <span className="rounded bg-accent/15 px-1.5 py-0.2 text-[9px] text-accent-text font-bold">LIVE</span>
            </div>
            <p className="text-[10px] text-faint">
              {segments.length} SEGMENTS INDEXÉS • CLIQUEZ SUR UN HORODATAGE POUR NAVIGUER
            </p>
          </div>
        </div>

        {/* Equalizer Soundwave Animation */}
        <div className="flex items-center gap-3">
          <div className="flex items-end gap-1 h-6 px-2 py-1 rounded bg-stone-950 border border-stone-800" title="Audio Waveform">
            <span className={`w-1 bg-accent rounded-full ${isPlaying ? "eq-bar-1" : "h-1 opacity-40"}`} />
            <span className={`w-1 bg-accent rounded-full ${isPlaying ? "eq-bar-2" : "h-3 opacity-40"}`} />
            <span className={`w-1 bg-accent rounded-full ${isPlaying ? "eq-bar-3" : "h-2 opacity-40"}`} />
            <span className={`w-1 bg-accent rounded-full ${isPlaying ? "eq-bar-4" : "h-4 opacity-40"}`} />
            <span className={`w-1 bg-accent rounded-full ${isPlaying ? "eq-bar-5" : "h-1.5 opacity-40"}`} />
          </div>

          <button
            onClick={handleCopyTranscript}
            aria-label="Copy transcript to clipboard"
            className="flex items-center gap-1 rounded border border-border-strong bg-surface-2 px-2.5 py-1.5 text-xs font-bold text-fg hover:border-accent hover:text-accent"
          >
            {copied ? <Check weight="bold" className="h-3.5 w-3.5 text-ok" /> : <Copy weight="bold" className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? "COPIÉ !" : "COPIER"}</span>
          </button>
        </div>
      </div>

      {/* Transcript Quick Search Filter */}
      <div className="mt-4 flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-3 py-1.5">
        <MagnifyingGlass weight="bold" className="h-4 w-4 text-faint" />
        <input
          type="text"
          placeholder="Rechercher dans la transcription (mots-clés, thèmes)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-transparent text-xs text-fg placeholder-faint outline-none"
        />
        {searchQuery && (
          <span className="text-[10px] text-accent font-bold">
            {filteredSegments.length} RÉSULTATS
          </span>
        )}
      </div>

      {/* Transcript Lines Timeline Stream */}
      <div className="mt-4 max-h-96 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {filteredSegments.map((segment, i) => {
          const isCurrent = activeSegmentIndex === i;

          return (
            <div
              key={i}
              onClick={() => setActiveSegmentIndex(i)}
              className={`group flex items-start gap-3 rounded-lg border-2 p-3 transition-all cursor-pointer ${
                isCurrent
                  ? "border-accent bg-accent-soft/30 shadow-[2px_2px_0px_0px_var(--color-accent)]"
                  : "border-border-strong/60 bg-surface-2/60 hover:border-border-strong hover:bg-surface"
              }`}
            >
              {/* Interactive Timestamp Badge */}
              <button
                aria-label={`Jump to timestamp ${segment.timestamp}`}
                className={`flex shrink-0 items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  isCurrent
                    ? "border-accent bg-accent text-accent-fg"
                    : "border-border-strong bg-surface text-accent group-hover:border-accent"
                }`}
              >
                <Clock weight="bold" className="h-3 w-3" />
                <span>{segment.timestamp}</span>
              </button>

              {/* Speaker & Transcript Content */}
              <div className="flex-1 text-xs">
                {segment.speaker && (
                  <span className="mr-2 inline-block font-bold text-accent uppercase">
                    {segment.speaker} :
                  </span>
                )}
                <span className="font-sans text-xs text-fg leading-relaxed">
                  {segment.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
