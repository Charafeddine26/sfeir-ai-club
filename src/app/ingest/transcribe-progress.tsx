'use client'

export function TranscribeProgress({
  phase, percent, elapsed,
}: { phase: 'converting' | 'transcribing'; percent?: number; elapsed: number }) {
  const label =
    phase === 'converting'
      ? "Conversion de l’audio…"
      : `Transcription en cours… ${percent ?? 0}%`
  const width = phase === 'converting' ? 8 : (percent ?? 0)
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  return (
    <div className="mt-3 rounded-xl border border-accent-soft-border bg-accent-soft p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-6 items-end gap-0.5" aria-hidden>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <span
              key={i}
              className="animate-wave w-1 rounded-full bg-accent"
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-accent-text">{label}</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-accent-soft-border">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${width}%` }}
            />
          </div>
        </div>
        <span className="tabular-nums text-xs text-muted">{mm}:{ss}</span>
      </div>
    </div>
  )
}
