import { AlertTriangle } from "lucide-react";
import { MESSAGE_EMAILS_EN_MASSE } from "@/lib/envoi-emails";
import { cn } from "@/lib/utils";

/** Explique pourquoi un bouton d'envoi d'e-mails en masse est grisé. */
export function AvisEmailsEnMasse({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-xl border border-[color-mix(in_oklch,var(--warning)_40%,transparent)] bg-[color-mix(in_oklch,var(--warning)_10%,transparent)] px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300",
        className,
      )}
    >
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      {MESSAGE_EMAILS_EN_MASSE}
    </p>
  );
}
