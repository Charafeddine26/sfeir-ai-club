'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import {
  EnvelopeSimple, Microphone, Paperclip, Sparkle, SpinnerGap, ArrowRight, Warning, LinkSimple, Check,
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

const PHASES = ['Lecture du texte...', 'Extraction des métadonnées...', 'Traduction FR / EN...', 'Presque prêt...']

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
        setObj(await res.json())
      } else {
        const reader = res.body!.getReader()
        const decoder = new TextDecoder()
        let buf = ''
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          try { setObj(JSON.parse(buf)) } catch { /* partial */ }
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
    <div className="grid gap-8 lg:grid-cols-[1fr_1fr] font-sans">
      {/* Left Input Console */}
      <div>
        {target ? (
          <div className="mb-5 flex items-start gap-3 rounded-xl border-2 border-accent bg-accent-soft p-4 font-mono">
            <LinkSimple weight="bold" className="mt-0.5 size-5 shrink-0 text-accent" />
            <div>
              <p className="text-xs font-extrabold uppercase text-accent-text">Rattachement à un épisode existant</p>
              <p className="mt-0.5 text-xs text-fg font-bold">{target.label}</p>
            </div>
          </div>
        ) : (
          <fieldset className="mb-5">
            <legend className="mb-2 font-mono text-xs font-bold uppercase text-fg">Type de source</legend>
            <div className="grid grid-cols-2 gap-3">
              <TypeCard active={kind === 'invite'} onClick={() => setKind('invite')} icon={<EnvelopeSimple weight="duotone" className="size-6 text-accent" />} title="Annonce / invitation" hint="Email ou .ics" />
              <TypeCard active={kind === 'transcript'} onClick={() => setKind('transcript')} icon={<Microphone weight="duotone" className="size-6 text-accent" />} title="Transcription" hint="Notes brutes" />
            </div>
          </fieldset>
        )}

        <label htmlFor="text" className="mb-2 block font-mono text-xs font-bold uppercase text-fg">Contenu de la source</label>
        <textarea
          id="text"
          rows={13}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Collez ici l'email d'annonce, les notes brutes ou la transcription..."
          className="w-full rounded-xl border-2 border-border-strong bg-surface p-4 font-mono text-xs leading-relaxed text-fg shadow-[3px_3px_0px_0px_var(--color-border-strong)] outline-none transition-all focus:border-accent focus:shadow-[4px_4px_0px_0px_var(--color-accent)]"
        />

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-4 font-mono text-xs">
          <Paperclip weight="bold" className="size-5 shrink-0 text-accent" />
          <label htmlFor="file" className="text-xs text-muted">
            Joindre un fichier <span className="font-bold text-fg">.txt / .ics</span>
          </label>
          <input ref={fileRef} id="file" type="file" accept=".txt,.ics" className="text-xs text-muted file:mr-3 file:rounded-md file:border-2 file:border-border-strong file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-fg file:shadow-xs hover:file:border-accent" />
        </div>

        {kind === 'transcript' && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-border-strong bg-surface-2 p-4 font-mono text-xs">
            <Microphone weight="bold" className="size-5 shrink-0 text-accent" />
            <label htmlFor="audio" className="text-xs text-muted">
              Transcrire un <span className="font-bold text-fg">enregistrement audio</span>
            </label>
            <input
              ref={audioRef}
              id="audio"
              type="file"
              accept="audio/*,video/*"
              disabled={prog !== null}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) transcribeAudio(f) }}
              className="text-xs text-muted file:mr-3 file:rounded-md file:border-2 file:border-border-strong file:bg-surface file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-fg file:shadow-xs hover:file:border-accent"
            />
          </div>
        )}

        {prog && <TranscribeProgress phase={prog.phase} percent={prog.percent} elapsed={elapsed} />}

        {error && (
          <p className="mt-3 flex items-center gap-2 font-mono text-xs font-bold text-red-600 dark:text-red-400">
            <Warning weight="fill" className="size-4" /> {error}
          </p>
        )}

        <button
          type="button"
          onClick={generate}
          disabled={status === 'working'}
          className="btn-accent mt-5 h-11 px-5 font-mono text-xs font-bold uppercase shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          {status === 'working'
            ? <><SpinnerGap weight="bold" className="size-4 animate-spin" /> {PHASES[phase]}</>
            : <><Sparkle weight="fill" className="size-4" /> Générer le brouillon avec l'IA</>}
        </button>
      </div>

      {/* Right Extracted Draft Preview */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="mb-2 font-mono text-xs font-bold text-fg uppercase flex items-center justify-between">
          <span>APERÇU DU BROUILLON EXTRACTEUR //</span>
          {status === 'ready' && <span className="text-ok font-bold">● EXTRACTION PRÊTE</span>}
        </div>

        <div className="rounded-xl border-2 border-border-strong bg-surface p-6 shadow-[4px_4px_0px_0px_var(--color-border-strong)] min-h-64">
          {status === 'idle' && !obj && (
            <div className="flex flex-col items-center justify-center p-8 text-center font-mono text-xs text-muted">
              <Sparkle className="size-8 text-faint mb-2" />
              <p>Le brouillon structuré généré par l'IA apparaîtra ici.</p>
            </div>
          )}

          {status === 'working' && !obj && (
            <div className="space-y-3" aria-hidden>
              <div className="h-7 w-3/4 animate-pulse rounded bg-surface-2 border border-border-strong" />
              <div className="h-4 w-full animate-pulse rounded bg-surface-2 border border-border-strong" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-surface-2 border border-border-strong" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-2 border border-border-strong" />
            </div>
          )}

          {obj && (
            <div>
              <h2 className="font-display text-2xl font-black leading-tight tracking-tight text-fg">
                {obj.title || 'Titre en cours...'}
              </h2>
              {obj.club && (
                <p className="mt-1 font-mono text-xs font-bold uppercase text-accent">{obj.club}</p>
              )}
              {obj.synopsisFr && (
                <p className="mt-4 font-sans text-xs leading-relaxed text-fg/90">{obj.synopsisFr}</p>
              )}
              {obj.synopsisEn && (
                <p className="mt-3 font-sans text-xs leading-relaxed text-muted border-l-2 border-accent pl-3">{obj.synopsisEn}</p>
              )}
              {obj.keyTakeaways && obj.keyTakeaways.length > 0 && (
                <div className="mt-4 space-y-1.5 font-sans text-xs">
                  <span className="font-mono text-[10px] font-bold text-accent uppercase">POINTS CLÉS EXTRACTS //</span>
                  {obj.keyTakeaways.map((t, i) => (
                    <div key={i} className="flex gap-2 text-fg">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
              )}
              {obj.credits && obj.credits.length > 0 && (
                <div className="mt-4 border-t border-border-strong/60 pt-3 font-mono text-xs">
                  <span className="text-faint text-[10px] font-bold">CRÉDITS : </span>
                  <span className="font-bold text-fg">{obj.credits.map((c) => c.name).join(', ')}</span>
                </div>
              )}
              {obj.topics && obj.topics.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[10px]">
                  {obj.topics.map((t, i) => (
                    <span key={i} className="rounded border border-border-strong bg-surface-2 px-2 py-0.5 font-bold text-accent">#{t}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {status === 'ready' && obj && (
          <button
            type="button"
            onClick={openReview}
            disabled={pending}
            className="btn-accent mt-4 h-11 w-full px-5 font-mono text-xs font-bold uppercase shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            {pending
              ? <><SpinnerGap weight="bold" className="size-4 animate-spin" /> Ouverture du studio de révision...</>
              : <>Ouvrir le studio de révision <ArrowRight weight="bold" className="size-4" /></>}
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
      className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left font-mono transition-all ${
        active
          ? 'border-accent bg-accent-soft shadow-[3px_3px_0px_0px_var(--color-accent)] -rotate-1'
          : 'border-border-strong bg-surface shadow-[2px_2px_0px_0px_var(--color-border-strong)] hover:border-accent hover:bg-surface-2'
      }`}
    >
      {icon}
      <span>
        <span className="block text-xs font-bold text-fg uppercase">{title}</span>
        <span className="mt-0.5 block text-[10px] text-muted">{hint}</span>
      </span>
    </button>
  )
}
