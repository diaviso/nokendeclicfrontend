"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Plusieurs choix dans une liste courte. Une valeur enregistrée hors de la
 * liste reste affichée : la masquer la ferait perdre à l'enregistrement.
 */
export function ChoixMultiples({
  options,
  valeur,
  onChange,
  libelle,
}: {
  options: readonly string[];
  valeur: string[];
  onChange: (valeur: string[]) => void;
  libelle: string;
}) {
  return (
    <div role="group" aria-label={libelle} className="flex flex-wrap gap-1.5">
      {[...new Set([...options, ...valeur])].map((option) => {
        const actif = valeur.includes(option);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={actif}
            onClick={() =>
              onChange(
                actif ? valeur.filter((v) => v !== option) : [...valeur, option],
              )
            }
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
              actif
                ? "border-primary bg-primary/10 text-primary"
                : "bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {actif ? <Check className="size-3" aria-hidden /> : null}
            {option}
          </button>
        );
      })}
    </div>
  );
}
