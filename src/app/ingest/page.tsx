import { ingestAction } from "@/app/actions";
import { SubmitButton } from "./submit-button";
import { EnvelopeSimple, Microphone, Paperclip } from "@phosphor-icons/react/dist/ssr";

export default function IngestPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-14">
      <p className="eyebrow">Nouveau brouillon</p>
      <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-fg">
        Ajouter un épisode
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Collez l’annonce d’un épisode ou une transcription brute. L’IA en prépare
        un brouillon structuré et bilingue ; vous le relisez et le validez avant
        publication.
      </p>

      <form action={ingestAction} className="mt-9 space-y-7">
        {/* Type — segmented control */}
        <fieldset>
          <legend className="field-label">Type de source</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="group flex cursor-pointer items-start gap-3 rounded-xl border border-border-strong bg-surface p-4 shadow-sm transition-colors has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:ring-2 has-[:checked]:ring-accent/25">
              <input type="radio" name="kind" value="invite" defaultChecked className="sr-only" />
              <EnvelopeSimple weight="duotone" className="mt-0.5 size-6 shrink-0 text-accent" />
              <span>
                <span className="block font-medium text-fg">Annonce / invitation</span>
                <span className="mt-0.5 block text-sm text-muted">
                  Email d’annonce ou fichier <code className="font-mono text-xs">.ics</code>
                </span>
              </span>
            </label>
            <label className="group flex cursor-pointer items-start gap-3 rounded-xl border border-border-strong bg-surface p-4 shadow-sm transition-colors has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:ring-2 has-[:checked]:ring-accent/25">
              <input type="radio" name="kind" value="transcript" className="sr-only" />
              <Microphone weight="duotone" className="mt-0.5 size-6 shrink-0 text-accent" />
              <span>
                <span className="block font-medium text-fg">Transcription</span>
                <span className="mt-0.5 block text-sm text-muted">
                  Notes de réunion brutes, à nettoyer
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        {/* Text */}
        <div>
          <label htmlFor="text" className="field-label">
            Contenu
          </label>
          <textarea
            id="text"
            name="text"
            rows={14}
            placeholder="Collez ici l’email d’annonce ou la transcription…"
            className="text-input resize-y font-mono text-sm leading-relaxed"
          />
        </div>

        {/* File */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-border-strong bg-surface-2 px-4 py-3">
          <Paperclip weight="bold" className="size-5 shrink-0 text-muted" />
          <label htmlFor="file" className="text-sm text-muted">
            …ou joindre un fichier <span className="font-medium text-fg">.txt / .ics</span>
          </label>
          <input
            id="file"
            type="file"
            name="file"
            accept=".txt,.ics"
            className="text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg file:shadow-sm hover:file:bg-border"
          />
        </div>

        <div className="flex items-center gap-4 pt-1">
          <SubmitButton />
          <p className="text-sm text-faint">
            Rien n’est publié automatiquement : vous validez à l’étape suivante.
          </p>
        </div>
      </form>
    </main>
  );
}
