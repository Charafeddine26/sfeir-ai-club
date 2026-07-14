"use client";

import { useFormStatus } from "react-dom";
import { SpinnerGap, Sparkle } from "@phosphor-icons/react";

export function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-accent h-11 px-5 text-sm">
      {pending ? (
        <>
          <SpinnerGap weight="bold" className="size-4 animate-spin" />
          Lecture en cours…
        </>
      ) : (
        <>
          <Sparkle weight="fill" className="size-4" />
          Générer le brouillon
        </>
      )}
    </button>
  );
}
