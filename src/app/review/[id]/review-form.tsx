'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus, X, Sparkle, Warning, LinkSimple, UserPlus, SpinnerGap, ArrowRight, Check
} from '@phosphor-icons/react'
import type { Club, Episode, Person, DraftCredit } from '@/db/schema'
import { approveAction, attachAction, type ApprovePayload } from '@/app/actions'
import { formatEpisodeDate } from '@/lib/format'

type Role = 'presenter' | 'co_presenter' | 'organizer'
const ROLE_LABEL: Record<Role, string> = {
  presenter: 'Présentateur',
  co_presenter: 'Co-présentateur',
  organizer: 'Organisateur',
}
const ARTIFACT_LABEL: Record<ApprovePayload['artifacts'][number]['kind'], string> = {
  slides: 'Slides', repo: 'Dépôt', recording: 'Enregistrement', other: 'Autre',
}

type CreditRow = { key: string; personId: string; newName: string; role: Role }

let keyCounter = 0
const nextKey = () => `k${keyCounter++}`

function toLocalInput(d: Date | string | null): string {
  if (!d) return ''
  const date = typeof d === 'string' ? new Date(d) : d
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function ReviewForm({
  draft, clubs, roster, attachCandidates, draftArtifacts,
}: {
  draft: Episode
  clubs: Club[]
  roster: Person[]
  attachCandidates: { id: string; title: string }[]
  draftArtifacts: ApprovePayload['artifacts']
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState(draft.title ?? '')
  const [clubId, setClubId] = useState(draft.clubId ?? '')
  const [episodeNumber, setEpisodeNumber] = useState(
    draft.episodeNumber != null ? String(draft.episodeNumber) : '',
  )
  const [dateLocal, setDateLocal] = useState(toLocalInput(draft.date))
  const [format, setFormat] = useState(draft.format ?? '')
  const [locationOnsite, setLocationOnsite] = useState(draft.locationOnsite ?? '')
  const [locationRemote, setLocationRemote] = useState(draft.locationRemote ?? '')
  const [synopsisFr, setSynopsisFr] = useState(draft.synopsisFr ?? '')
  const [synopsisEn, setSynopsisEn] = useState(draft.synopsisEn ?? '')
  const [takeaways, setTakeaways] = useState<string[]>(draft.keyTakeaways ?? [])
  const [audienceLists, setAudienceLists] = useState<string[]>(draft.audienceLists ?? [])
  const [topics, setTopics] = useState<string[]>(draft.draftTopics ?? [])
  const [topicDraft, setTopicDraft] = useState('')
  const [artifacts, setArtifacts] = useState<ApprovePayload['artifacts']>(draftArtifacts)

  const [credits, setCredits] = useState<CreditRow[]>(() =>
    (draft.draftCredits as DraftCredit[]).map((c) => ({
      key: nextKey(),
      personId: c.suggestedPersonId ?? '',
      newName: c.suggestedPersonId ? '' : c.name,
      role: c.role,
    })),
  )

  const clubName = useMemo(
    () => clubs.find((c) => c.id === clubId)?.name ?? null,
    [clubId, clubs],
  )
  const showAttach = draft.sourceKind === 'transcript' && attachCandidates.length > 0
  const [attachTarget, setAttachTarget] = useState(attachCandidates[0]?.id ?? '')

  const previewDate = dateLocal ? new Date(dateLocal) : null
  const presenterNames = credits
    .filter((c) => c.role !== 'organizer')
    .map((c) => c.personId ? roster.find((r) => r.id === c.personId)?.displayName : c.newName)
    .filter(Boolean) as string[]
  const organizerNames = credits
    .filter((c) => c.role === 'organizer')
    .map((c) => c.personId ? roster.find((r) => r.id === c.personId)?.displayName : c.newName)
    .filter(Boolean) as string[]

  function updateCredit(key: string, patch: Partial<CreditRow>) {
    setCredits((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  function submit() {
    setError(null)
    if (!clubId) { setError('Choisissez un club avant de publier.'); return }
    const payload: ApprovePayload = {
      episodeId: draft.id,
      clubId,
      episodeNumber: episodeNumber.trim() ? Number(episodeNumber) : null,
      title: title.trim(),
      dateIso: dateLocal ? new Date(dateLocal).toISOString() : null,
      format: format.trim() || null,
      locationOnsite: locationOnsite.trim() || null,
      locationRemote: locationRemote.trim() || null,
      synopsisFr: synopsisFr.trim() || null,
      synopsisEn: synopsisEn.trim() || null,
      keyTakeaways: takeaways.map((t) => t.trim()).filter(Boolean),
      audienceLists: audienceLists.map((a) => a.trim()).filter(Boolean),
      topics: topics.map((t) => t.trim()).filter(Boolean),
      credits: credits.map((c) => ({
        personId: c.personId || undefined,
        newName: c.personId ? undefined : (c.newName.trim() || undefined),
        role: c.role,
      })).filter((c) => c.personId || c.newName),
      artifacts: artifacts.filter((a) => a.url.trim().length > 0),
    }

    startTransition(async () => {
      try {
        await approveAction(JSON.stringify(payload))
      } catch (e) {
        if (e instanceof Error && !/NEXT_REDIRECT/.test(e.message)) setError(e.message)
      }
    })
  }

  function attach() {
    setError(null)
    if (!attachTarget) return
    startTransition(async () => {
      try {
        await attachAction(draft.id, attachTarget)
      } catch (e) {
        if (e instanceof Error && !/NEXT_REDIRECT/.test(e.message)) setError(e.message)
      }
    })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-12 font-sans">
      {/* Masthead */}
      <section className="relative overflow-hidden rounded-2xl border-2 border-border-strong bg-surface p-6 shadow-[5px_5px_0px_0px_var(--color-border-strong)] md:p-8 mb-10">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/10 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-30" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded border border-border-strong bg-surface-2 px-3 py-1 font-mono text-[11px] font-bold text-fg shadow-xs">
            <span className="inline-block size-2 rounded-full bg-accent animate-pulse" />
            <span>CONTROL ROOM // RÉVISION & PUBLICATION DE BROUILLON</span>
          </div>

          <h1 className="mt-4 font-display text-4xl font-black leading-tight tracking-tight text-fg sm:text-5xl">
            Révision de la session
          </h1>
          <p className="mt-2 font-sans text-sm text-muted max-w-2xl">
            Vérifiez et ajustez les métadonnées extraites par l'IA avant d'officialiser la publication.
          </p>
        </div>
      </section>

      {/* Main Form Grid */}
      <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        {/* Left Edit Controls Column */}
        <div className="space-y-6">
          {showAttach && (
            <div className="rounded-xl border-2 border-accent bg-accent-soft p-5 shadow-[3px_3px_0px_0px_var(--color-accent)] font-mono">
              <div className="flex items-center gap-2 font-bold text-accent-text text-xs uppercase">
                <LinkSimple weight="bold" className="size-4 text-accent" />
                <span>RATTACHEMENT À UN ÉPISODE EXISTANT</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                Cette transcription correspond-elle à une session déjà annoncée ?
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select
                  value={attachTarget}
                  onChange={(e) => setAttachTarget(e.target.value)}
                  className="rounded-lg border-2 border-border-strong bg-surface px-3 py-1.5 text-xs font-bold text-fg outline-none"
                >
                  {attachCandidates.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={attach}
                  disabled={pending}
                  className="btn-accent h-8 px-3 text-xs font-bold uppercase"
                >
                  {pending ? <SpinnerGap className="size-3.5 animate-spin" /> : 'Rattacher & enrichir'}
                </button>
              </div>
            </div>
          )}

          <div className="rounded-xl border-2 border-border-strong bg-surface p-6 shadow-[4px_4px_0px_0px_var(--color-border-strong)] space-y-5">
            <Field label="TITRE DE L'ÉPISODE">
              <input
                type="text"
                className="w-full rounded-lg border-2 border-border-strong bg-surface px-3.5 py-2.5 font-display text-lg font-bold text-fg outline-none focus:border-accent"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-2 gap-4 font-mono">
              <Field label="CLUB TECHNIQUE">
                <select
                  className="w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-2 text-xs font-bold text-fg outline-none focus:border-accent"
                  value={clubId}
                  onChange={(e) => setClubId(e.target.value)}
                >
                  <option value="">Choisir un club...</option>
                  {clubs.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </Field>

              <Field label="NUMÉRO ÉPISODE">
                <input
                  type="number"
                  className="w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-2 text-xs font-bold text-fg outline-none focus:border-accent"
                  value={episodeNumber}
                  onChange={(e) => setEpisodeNumber(e.target.value)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4 font-mono">
              <Field label="DATE & HEURE">
                <input
                  type="datetime-local"
                  className="w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-2 text-xs font-bold text-fg outline-none focus:border-accent"
                  value={dateLocal}
                  onChange={(e) => setDateLocal(e.target.value)}
                />
              </Field>

              <Field label="FORMAT">
                <input
                  type="text"
                  placeholder="ex: Midi, Workshop"
                  className="w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-2 text-xs font-bold text-fg outline-none focus:border-accent"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4 font-mono">
              <Field label="LIEU SUR PLACE">
                <input
                  type="text"
                  className="w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-2 text-xs font-bold text-fg outline-none focus:border-accent"
                  value={locationOnsite}
                  onChange={(e) => setLocationOnsite(e.target.value)}
                />
              </Field>

              <Field label="LIEN DISTANCIEL">
                <input
                  type="text"
                  placeholder="Google Meet"
                  className="w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-2 text-xs font-bold text-fg outline-none focus:border-accent"
                  value={locationRemote}
                  onChange={(e) => setLocationRemote(e.target.value)}
                />
              </Field>
            </div>

            <Field label="SYNOPSIS (FR)">
              <textarea
                rows={4}
                className="w-full rounded-lg border-2 border-border-strong bg-surface p-3 font-sans text-xs text-fg leading-relaxed outline-none focus:border-accent"
                value={synopsisFr}
                onChange={(e) => setSynopsisFr(e.target.value)}
              />
            </Field>

            <Field label="SYNOPSIS (EN)">
              <textarea
                rows={4}
                className="w-full rounded-lg border-2 border-border-strong bg-surface p-3 font-sans text-xs text-fg leading-relaxed outline-none focus:border-accent"
                value={synopsisEn}
                onChange={(e) => setSynopsisEn(e.target.value)}
              />
            </Field>

            {/* Credits Section */}
            <div className="border-t-2 border-border-strong/60 pt-4 font-mono">
              <label className="mb-2 block text-xs font-bold uppercase text-fg">CRÉDITS INTERVENANTS & ORGANISATEURS</label>
              <div className="space-y-2">
                {credits.map((c) => (
                  <div key={c.key} className="flex flex-wrap items-center gap-2">
                    <select
                      className="rounded-lg border-2 border-border-strong bg-surface px-2.5 py-1.5 text-xs font-bold text-fg min-w-0 flex-1 outline-none"
                      value={c.personId}
                      onChange={(e) => updateCredit(c.key, { personId: e.target.value, newName: e.target.value ? '' : c.newName })}
                    >
                      <option value="">+ Nouveau nom libre...</option>
                      {roster.map((r) => (
                        <option key={r.id} value={r.id}>{r.displayName}</option>
                      ))}
                    </select>

                    {!c.personId && (
                      <input
                        type="text"
                        placeholder="Nom prénom"
                        className="rounded-lg border-2 border-border-strong bg-surface px-2.5 py-1.5 text-xs font-bold text-fg min-w-0 flex-1 outline-none"
                        value={c.newName}
                        onChange={(e) => updateCredit(c.key, { newName: e.target.value })}
                      />
                    )}

                    <select
                      className="rounded-lg border-2 border-border-strong bg-surface px-2 py-1.5 text-xs font-bold text-accent outline-none"
                      value={c.role}
                      onChange={(e) => updateCredit(c.key, { role: e.target.value as Role })}
                    >
                      {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                        <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      aria-label="Retirer le crédit"
                      onClick={() => setCredits((rows) => rows.filter((r) => r.key !== c.key))}
                      className="grid size-8 place-items-center rounded-lg border-2 border-border-strong bg-surface-2 text-muted hover:border-accent hover:text-accent"
                    >
                      <X weight="bold" className="size-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setCredits((rows) => [...rows, { key: nextKey(), personId: '', newName: '', role: 'presenter' }])}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline uppercase"
              >
                <Plus weight="bold" className="size-3.5" /> Ajouter un crédit
              </button>
            </div>

            {/* Topics */}
            <div className="border-t-2 border-border-strong/60 pt-4 font-mono">
              <label className="mb-2 block text-xs font-bold uppercase text-fg">SUJETS & TAGS</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {topics.map((t, i) => (
                  <span key={`${t}-${i}`} className="inline-flex items-center gap-1 rounded border-2 border-border-strong bg-surface-2 px-2 py-0.5 text-xs font-bold text-accent">
                    #{t}
                    <button type="button" aria-label={`Retirer ${t}`} onClick={() => setTopics((ts) => ts.filter((_, j) => j !== i))}>
                      <X weight="bold" className="size-3 text-muted hover:text-accent" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                type="text"
                placeholder="Ajouter un sujet, puis Entrée"
                className="w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-1.5 text-xs font-bold text-fg outline-none focus:border-accent"
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const v = topicDraft.trim()
                    if (v && !topics.includes(v)) setTopics((ts) => [...ts, v])
                    setTopicDraft('')
                  }
                }}
              />
            </div>

            {/* Key Takeaways */}
            <StringList label="POINTS CLÉS & ENSEIGNEMENTS" values={takeaways} setValues={setTakeaways} placeholder="Un point clé" />

            {/* Audience Lists */}
            <StringList label="LISTES DE DIFFUSION" values={audienceLists} setValues={setAudienceLists} placeholder="liste@sfeir.com" mono />

            {/* Artifacts */}
            <div className="border-t-2 border-border-strong/60 pt-4 font-mono">
              <label className="mb-2 block text-xs font-bold uppercase text-fg">RESSOURCES & LIENS (URL)</label>
              <div className="space-y-2">
                {artifacts.map((a, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <select
                      className="rounded-lg border-2 border-border-strong bg-surface px-2.5 py-1.5 text-xs font-bold text-fg w-32 shrink-0 outline-none"
                      value={a.kind}
                      onChange={(e) => setArtifacts((rows) => rows.map((r, j) => j === i ? { ...r, kind: e.target.value as typeof a.kind } : r))}
                    >
                      {(Object.keys(ARTIFACT_LABEL) as (keyof typeof ARTIFACT_LABEL)[]).map((k) => (
                        <option key={k} value={k}>{ARTIFACT_LABEL[k]}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="rounded-lg border-2 border-border-strong bg-surface px-2.5 py-1.5 text-xs font-bold text-fg min-w-0 flex-1 outline-none"
                      placeholder="https://..."
                      value={a.url}
                      onChange={(e) => setArtifacts((rows) => rows.map((r, j) => j === i ? { ...r, url: e.target.value } : r))}
                    />
                    <button
                      type="button"
                      aria-label="Retirer la ressource"
                      onClick={() => setArtifacts((rows) => rows.filter((_, j) => j !== i))}
                      className="grid size-8 shrink-0 place-items-center rounded-lg border-2 border-border-strong bg-surface-2 text-muted hover:border-accent hover:text-accent"
                    >
                      <X weight="bold" className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setArtifacts((rows) => [...rows, { kind: 'slides', url: '', label: null }])}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline uppercase"
              >
                <Plus weight="bold" className="size-3.5" /> Ajouter une ressource
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-3 flex items-center gap-2 font-mono text-xs font-bold text-red-600 dark:text-red-400">
              <Warning weight="fill" className="size-4" /> {error}
            </p>
          )}

          {/* Submit Action */}
          <div className="rounded-xl border-2 border-border-strong bg-surface p-5 shadow-[4px_4px_0px_0px_var(--color-border-strong)] font-mono">
            <button
              type="button"
              onClick={submit}
              disabled={pending}
              className="btn-accent h-12 w-full px-6 text-xs font-black uppercase shadow-[3px_3px_0px_0px_var(--color-border-strong)] transition-all hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[4px_4px_0px_0px_var(--color-accent)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              {pending
                ? <><SpinnerGap weight="bold" className="size-4 animate-spin" /> Publication en cours...</>
                : <><Sparkle weight="fill" className="size-4" /> Publier l'épisode dans l'archive 🚀</>}
            </button>
            <p className="mt-2 text-[10px] text-faint text-center uppercase">
              La publication notifie automatiquement la communauté SFEIR.
            </p>
          </div>
        </div>

        {/* Right Live Episode Preview Card */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-2 font-mono text-xs font-bold uppercase text-fg">
            APERÇU DE LA PAGE ÉPISODE //
          </div>

          <article className="rounded-xl border-2 border-border-strong bg-surface shadow-[4px_4px_0px_0px_var(--color-border-strong)] overflow-hidden font-sans">
            <div className="border-b-2 border-border-strong bg-surface-2 px-5 py-3 font-mono text-xs font-bold text-accent uppercase flex items-center justify-between">
              <span>{clubName ?? 'CLUB NON DÉFINI'}</span>
              {episodeNumber && <span className="rounded bg-fg px-1.5 py-0.2 text-[10px] text-bg">ÉP. {episodeNumber}</span>}
            </div>

            <div className="p-6">
              <h2 className="font-display text-2xl font-black leading-tight tracking-tight text-fg">
                {title || 'Titre de l\'épisode'}
              </h2>

              <p className="mt-2 font-mono text-xs text-faint">
                {formatEpisodeDate(previewDate)}
              </p>

              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs text-muted">
                {format && <span>Format : {format}</span>}
                {locationOnsite && <span>• {locationOnsite}</span>}
                {locationRemote && <span>• {locationRemote}</span>}
              </div>

              {(presenterNames.length > 0 || organizerNames.length > 0) && (
                <div className="mt-5 border-t border-border-strong/60 pt-4 font-mono text-xs">
                  {presenterNames.length > 0 && (
                    <div className="mb-2">
                      <span className="text-faint text-[10px] font-bold uppercase">PRÉSENTÉ PAR : </span>
                      <span className="font-bold text-fg">{presenterNames.join(', ')}</span>
                    </div>
                  )}
                  {organizerNames.length > 0 && (
                    <div>
                      <span className="text-faint text-[10px] font-bold uppercase">ORGANISÉ PAR : </span>
                      <span className="font-bold text-fg">{organizerNames.join(', ')}</span>
                    </div>
                  )}
                </div>
              )}

              {synopsisFr && (
                <div className="mt-5 border-t border-border-strong/60 pt-4">
                  <span className="font-mono text-[10px] font-bold text-accent uppercase">SYNOPSIS //</span>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-fg">{synopsisFr}</p>
                </div>
              )}

              {takeaways.filter(Boolean).length > 0 && (
                <div className="mt-5 border-t border-border-strong/60 pt-4">
                  <span className="font-mono text-[10px] font-bold text-accent uppercase">POINTS CLÉS //</span>
                  <ul className="mt-2 space-y-1.5 font-sans text-xs">
                    {takeaways.filter(Boolean).map((t, i) => (
                      <li key={i} className="flex gap-2 text-fg">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {topics.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-1 font-mono text-[10px]">
                  {topics.map((t, i) => (
                    <span key={`${t}-${i}`} className="rounded border border-border-strong bg-surface-2 px-2 py-0.5 font-bold text-accent">#{t}</span>
                  ))}
                </div>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block font-mono text-xs font-bold uppercase text-fg">{label}</label>
      {children}
    </div>
  )
}

function StringList({
  label, values, setValues, placeholder, mono,
}: {
  label: string
  values: string[]
  setValues: React.Dispatch<React.SetStateAction<string[]>>
  placeholder: string
  mono?: boolean
}) {
  return (
    <div className="border-t-2 border-border-strong/60 pt-4 font-mono">
      <label className="mb-2 block text-xs font-bold uppercase text-fg">{label}</label>
      <div className="space-y-2">
        {values.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="text"
              className={`w-full rounded-lg border-2 border-border-strong bg-surface px-3 py-1.5 text-xs font-bold text-fg outline-none focus:border-accent ${mono ? 'font-mono' : ''}`}
              value={v}
              placeholder={placeholder}
              onChange={(e) => setValues((rows) => rows.map((r, j) => (j === i ? e.target.value : r)))}
            />
            <button
              type="button"
              aria-label="Retirer"
              onClick={() => setValues((rows) => rows.filter((_, j) => j !== i))}
              className="grid size-8 shrink-0 place-items-center rounded-lg border-2 border-border-strong bg-surface-2 text-muted hover:border-accent hover:text-accent"
            >
              <X weight="bold" className="size-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setValues((rows) => [...rows, ''])}
        className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline uppercase"
      >
        <Plus weight="bold" className="size-3.5" /> Ajouter une ligne
      </button>
    </div>
  )
}
