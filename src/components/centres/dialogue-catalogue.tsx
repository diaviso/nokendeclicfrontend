"use client";

import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpenText, Check, FileUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConsoleChamp, ConsoleDialogue } from "@/components/admin/console-kit";
import { errorMessage } from "@/lib/api";
import type { Catalogue, EnvoiCatalogue } from "@/lib/api/centres";
import { formatFileSize } from "@/lib/format";

const FORMATS = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp";
const TAILLE_MAX = 15 * 1024 * 1024;

/** Dépôt ou correction d'un catalogue, par le centre ou par l'administration. */
export function DialogueCatalogue({
  catalogue,
  titre,
  description,
  valider,
  prealable,
  pret = true,
  envoyer,
  onEnvoye,
  onFermer,
}: {
  /** Fourni : correction de ce catalogue, fichier facultatif. */
  catalogue?: Catalogue;
  titre: string;
  description: string;
  /** Libellé du bouton d'envoi. */
  valider: string;
  /** Champs placés avant le titre (choix du centre, côté console). */
  prealable?: React.ReactNode;
  pret?: boolean;
  envoyer: (envoi: EnvoiCatalogue) => Promise<unknown>;
  onEnvoye: () => void | Promise<void>;
  onFermer: () => void;
}) {
  const champ = useRef<HTMLInputElement>(null);
  const [nom, setNom] = useState(catalogue?.titre ?? "");
  const [texte, setTexte] = useState(catalogue?.description ?? "");
  const [fichier, setFichier] = useState<File | null>(null);

  const trop = Boolean(fichier && fichier.size > TAILLE_MAX);
  const valide =
    pret && nom.trim().length >= 3 && !trop && Boolean(fichier || catalogue);

  const envoi = useMutation({
    mutationFn: () =>
      envoyer({ titre: nom.trim(), description: texte.trim(), fichier }),
    onSuccess: async () => {
      await onEnvoye();
      onFermer();
    },
    onError: (error) =>
      toast.error("Envoi impossible", { description: errorMessage(error) }),
  });

  return (
    <ConsoleDialogue
      onFermer={onFermer}
      icone={BookOpenText}
      teinte="var(--c-rose)"
      titre={titre}
      description={description}
      onSubmit={() => valide && !envoi.isPending && envoi.mutate()}
      pied={
        <>
          <Button type="button" variant="ghost" className="rounded-lg" onClick={onFermer}>
            Annuler
          </Button>
          <Button type="submit" className="rounded-lg" disabled={!valide || envoi.isPending}>
            {envoi.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {envoi.isPending ? "Envoi en cours…" : valider}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {prealable}
        <ConsoleChamp id="catalogue-titre" libelle="Titre" requis>
          <Input
            id="catalogue-titre"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            maxLength={160}
            placeholder="Catalogue des formations 2027"
          />
        </ConsoleChamp>
        <ConsoleChamp id="catalogue-description" libelle="Présentation">
          <Textarea
            id="catalogue-description"
            rows={3}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            maxLength={1000}
            placeholder="Ce que le jeune y trouvera : filières, tarifs, dates de rentrée…"
          />
        </ConsoleChamp>
        <ConsoleChamp
          id="catalogue-fichier"
          libelle="Fichier"
          requis={!catalogue}
          erreur={trop ? "Ce fichier dépasse 15 Mo." : undefined}
          aide="PDF, Word ou image, 15 Mo au maximum. Le PDF s'ouvre partout ; un fichier Word demande une application sur le téléphone."
        >
          <input
            ref={champ}
            id="catalogue-fichier"
            type="file"
            accept={FORMATS}
            className="sr-only"
            onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            onClick={() => champ.current?.click()}
            className="flex w-full items-center gap-3 rounded-xl border border-dashed bg-muted/20 p-4 text-left text-sm outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <FileUp className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                {fichier?.name ?? catalogue?.nomFichier ?? "Choisir un fichier"}
              </span>
              <span className="block text-xs text-muted-foreground">
                {fichier
                  ? formatFileSize(fichier.size)
                  : catalogue
                    ? "Fichier actuel. Touchez pour le remplacer."
                    : "Depuis votre téléphone ou votre ordinateur"}
              </span>
            </span>
          </button>
        </ConsoleChamp>
      </div>
    </ConsoleDialogue>
  );
}
