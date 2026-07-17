'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import {
  EnvelopeSimple, Microphone, Paperclip, Sparkle, SpinnerGap, ArrowRight, Warning, LinkSimple,
} from '@phosphor-icons/react'
import { persistDraftAction } from '@/app/actions'
import { TranscribeProgress } from './transcribe-progress'

export type AttachTarget = { id: string; label: string }

type Kind = 'invite' | 'transcript'
type Extraction = {
  title?: string
  club?: string
  synopsisFr?: string
  synopsisEn?: string
  credits?: { name: string; role: string }[]
  topics?: string[]
  keyTakeaways?: string[]
}

const PHASES = ['Lecture du texte…', 'Extraction des métadonnées…', 'Traduction FR / EN…', 'Presque prêt…']

export function IngestForm({ target = null }: { target?: AttachTarget | null }) {
  const [kind, setKind] = useState<Kind>(target ? 'transcript' : 'invite')
  const [text, setText] = useState('')
  const [icsRaw, setIcsRaw] = useState<string | undefined>(undefined)
  const [status, setStatus] = useState<'idle' | 'working' | 'ready'>('idle')
  const [phase, setPhase] = useState(0)
  const [obj, setObj] = useState<Extraction | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const fileRef = useRef<HTMLInputElement>(null)
  const audioRef = useRef<HTMLInputElement>(null)
  const [prog, setProg] = useState<{ phase: 'converting' | 'transcribing'; percent?: number } | null>(null)
  const [elapsed, setElapsed] = useState(0)

  // cycle staged status messages while working (never a frozen spinner — spec §9.2)
  useEffect(() => {
    if (status !== 'working') return
    const t = setInterval(() => setPhase((p) => Math.min(p + 1, PHASES.length - 1)), 1200)
    return () => clearInterval(t)
  }, [status])

  useEffect(() => {
    if (!prog) { setElapsed(0); return }
    const t = setInterval(() => setElapsed((e) => e + 1), 1000)
    return () => clearInterval(t)
  }, [prog])

  async function generate() {
    setError(null)
    setObj(null)
    setPhase(0)

    let body = text
    let ics = icsRaw
    const file = fileRef.current?.files?.[0]
    if (file && file.size > 0) {
      const content = await file.text()
      if (file.name.toLowerCase().endsWith('.ics')) ics = content
      else body = body ? `${body}\n\n${content}` : content
    }
    setText(body)
    setIcsRaw(ics)
    if (!body.trim() && !ics) { setError('Collez un texte ou joignez un fichier.'); return }

    setStatus('working')
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, text: body, icsRaw: ics }),
      })
      if (!res.ok) throw new Error(`Extraction échouée (${res.status})`)

      const ct = res.headers.get('content-type') ?? ''
      if (ct.includes('application/json')) {
        // replay mode: full object at once
        setObj(await res.json())
      } else {
        // live stream: accumulate, render authoritative object on completion
        const reader = res.body!.getReader()
        const decoder = new TextDecoder()
        let buf = ''
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          try { setObj(JSON.parse(buf)) } catch { /* partial — keep staged status */ }
        }
        setObj(JSON.parse(buf))
      }
      setStatus('ready')
    } catch (e) {
      setStatus('idle')
      setError(e instanceof Error ? e.message : 'Erreur inconnue')
    }
  }

  async function transcribeAudio(file: File) {
    setError(null)
    setProg({ phase: 'converting' })
    try {
      const form = new FormData()
      form.set('audio', file)
      const res = await fetch('/api/transcribe', { method: 'POST', body: form })
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error ?? `Transcription échouée (${res.status})`)
      }
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        let nl: number
        while ((nl = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, nl).trim()
          buf = buf.slice(nl + 1)
          if (!line) continue
          const evt = JSON.parse(line)
          if (evt.type === 'progress') setProg({ phase: evt.phase, percent: evt.percent })
          else if (evt.type === 'result') setText((t) => (t ? `${t}\n\n${evt.text}` : evt.text))
          else if (evt.type === 'error') throw new Error(evt.message)
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Transcription échouée.')
    } finally {
      setProg(null)
      if (audioRef.current) audioRef.current.value = ''
    }
  }

  function openReview() {
    if (!obj) return
    startTransition(async () => {
      try {
        await persistDraftAction(kind, text, icsRaw, JSON.stringify(obj), target?.id)
      } catch (e) {
        if (e instanceof Error && !/NEXT_REDIRECT/.test(e.message)) setError(e.message)
      }
    })
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
      {/* Input */}
      <div>
        {target ? (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-accent-soft-border bg-accent-soft p-4">
            <LinkSimple weight="bold" className="mt-0.5 size-5 shrink-0 text-accent" />
            <div>
              <p className="text-sm font-medium text-accent-text">Rattachement à un épisode existant</p>
              <p className="mt-0.5 text-sm text-muted">{target.label}</p>
            </div>
          </div>
        ) : (
          <fieldset className="mb-5">
            <legend className="field-label">Type de source</legend>
            <div className="grid grid-cols-2 gap-3">
              <TypeCard active={kind === 'invite'} onClick={() => setKind('invite')} icon={<EnvelopeSimple weight="duotone" className="size-6 text-accent" />} title="Annonce / invitation" hint="Email ou .ics" />
              <TypeCard active={kind === 'transcript'} onClick={() => setKind('transcript')} icon={<Microphone weight="duotone" className="size-6 text-accent" />} title="Transcription" hint="Notes brutes" />
            </div>
          </fieldset>
        )}

        <label htmlFor="text" className="field-label">Contenu</label>
        <textarea
          id="text"
          rows={13}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Collez ici l’email d’annonce ou la transcription…"
          className="text-input resize-y font-mono text-sm leading-relaxed"
        />

        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface-2 px-4 py-3">
          <Paperclip weight="bold" className="size-5 shrink-0 text-muted" />
          <label htmlFor="file" className="text-sm text-muted">
            …ou joindre <span className="font-medium text-fg">.txt / .ics</span>
          </label>
          <input ref={fileRef} id="file" type="file" accept=".txt,.ics" className="text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg file:shadow-sm hover:file:bg-border" />
        </div>

        {kind === 'transcript' && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface-2 px-4 py-3">
            <Microphone weight="bold" className="size-5 shrink-0 text-muted" />
            <label htmlFor="audio" className="text-sm text-muted">
              …ou transcrire un <span className="font-medium text-fg">enregistrement audio</span>
            </label>
            <input
              ref={audioRef}
              id="audio"
              type="file"
              accept="audio/*,video/*"
              disabled={prog !== null}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) transcribeAudio(f) }}
              className="text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg file:shadow-sm hover:file:bg-border"
            />
          </div>
        )}

        {prog && <TranscribeProgress phase={prog.phase} percent={prog.percent} elapsed={elapsed} />}

        {error && (
          <p className="mt-3 flex items-center gap-2 text-sm text-red-600 dark:text-red-400">
            <Warning weight="fill" className="size-4" /> {error}
          </p>
        )}

        <button type="button" onClick={generate} disabled={status === 'working'} className="btn-accent mt-5 h-11 px-5 text-sm">
          {status === 'working'
            ? <><SpinnerGap weight="bold" className="size-4 animate-spin" /> {PHASES[phase]}</>
            : <><Sparkle weight="fill" className="size-4" /> Générer le brouillon</>}
        </button>
      </div>

      {/* Preview */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="eyebrow mb-2">Aperçu extrait</p>
        <div className="surface-card min-h-64 p-6">
          {status === 'idle' && !obj && (
            <p className="text-sm text-muted">Le brouillon extrait apparaîtra ici.</p>
          )}
          {status === 'working' && !obj && (
            <div className="space-y-3" aria-hidden>
              <div className="h-7 w-3/4 animate-pulse rounded bg-surface-2" />
              <div className="h-4 w-full animate-pulse rounded bg-surface-2" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-surface-2" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" />
            </div>
          )}
          {obj && (
            <div>
              <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-fg">
                {obj.title || 'Titre en cours…'}
              </h2>
              {obj.club && <p className="mt-1 text-sm text-accent-text">{obj.club}</p>}
              {obj.synopsisFr && <p className="mt-4 leading-relaxed text-fg/90">{obj.synopsisFr}</p>}
              {obj.synopsisEn && <p className="mt-3 leading-relaxed text-muted">{obj.synopsisEn}</p>}
              {obj.keyTakeaways && obj.keyTakeaways.length > 0 && (
                <ul className="mt-4 space-y-1.5">
                  {obj.keyTakeaways.map((t, i) => (
                    <li key={i} className="flex gap-2 text-sm text-fg/90">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />{t}
                    </li>
                  ))}
                </ul>
              )}
              {obj.credits && obj.credits.length > 0 && (
                <p className="mt-4 text-sm text-muted">
                  {obj.credits.map((c) => c.name).join(', ')}
                </p>
              )}
              {obj.topics && obj.topics.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {obj.topics.map((t, i) => <span key={i} className="chip">{t}</span>)}
                </div>
              )}
            </div>
          )}
        </div>

        {status === 'ready' && obj && (
          <button type="button" onClick={openReview} disabled={pending} className="btn-accent mt-4 h-11 w-full px-5 text-sm">
            {pending ? <><SpinnerGap weight="bold" className="size-4 animate-spin" /> Ouverture…</> : <>Ouvrir la révision <ArrowRight weight="bold" className="size-4" /></>}
          </button>
        )}
      </div>
    </div>
  )
}

function TypeCard({ active, onClick, icon, title, hint }: {
  active: boolean; onClick: () => void; icon: React.ReactNode; title: string; hint: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-start gap-3 rounded-xl border p-4 text-left shadow-sm transition-colors ${
        active ? 'border-accent bg-accent-soft ring-2 ring-accent/25' : 'border-border-strong bg-surface hover:bg-surface-2'
      }`}
    >
      {icon}
      <span>
        <span className="block font-medium text-fg">{title}</span>
        <span className="mt-0.5 block text-sm text-muted">{hint}</span>
      </span>
    </button>
  )
}
