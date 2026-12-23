"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, KeyRound, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConsoleDialogue } from "@/components/admin/console-kit";
import { CLE_CENTRES } from "@/components/admin/dialogue-centre";
import { useDebounced } from "@/hooks/use-debounced";
import {
  adminApi,
  centresApi,
  errorMessage,
  type CentrePourAdministration,
} from "@/lib/api";
import { fullName } from "@/lib/format";

/** Comptes partenaires qui ouvrent l'espace d'un centre. */
export function DialogueAccesCentre({
  centre,
  onFermer,
}: {
  centre: CentrePourAdministration;
  onFermer: () => void;
}) {
  const queryClient = useQueryClient();
  const [recherche, setRecherche] = useState("");
  const [choisis, setChoisis] = useState(
    () => new Map(centre.gestionnaires.map((g) => [g.id, `${fullName(g)} (${g.email})`])),
  );
  const terme = useDebounced(recherche.trim());

  const { data, isFetching } = useQuery({
    queryKey: ["admin", "users", "partenaires", terme],
    queryFn: () => adminApi.users({ role: "PARTENAIRE", search: terme, limit: 30 }),
    placeholderData: (precedent) => precedent,
  });

  const lignes = new Map(choisis);
  for (const compte of data?.data ?? []) {
    lignes.set(compte.id, `${fullName(compte)} (${compte.email})`);
  }

  const enregistrer = useMutation({
    mutationFn: () => centresApi.definirGestionnaires(centre.id, [...choisis.keys()]),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLE_CENTRES });
      toast.success("Accès du centre enregistrés");
      onFermer();
    },
    onError: (error) =>
      toast.error("Enregistrement impossible", { description: errorMessage(error) }),
  });

  return (
    <ConsoleDialogue
      onFermer={onFermer}
      icone={KeyRound}
      teinte="var(--c-violet)"
      titre={`Accès de ${centre.nom}`}
      description="Les comptes cochés déposent les catalogues de ce centre et voient ses statistiques, et celles d'aucun autre."
      pied={
        <>
          <Button type="button" variant="ghost" className="rounded-lg" onClick={onFermer}>
            Annuler
          </Button>
          <Button
            className="rounded-lg"
            disabled={enregistrer.isPending}
            onClick={() => enregistrer.mutate()}
          >
            {enregistrer.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            Enregistrer ({choisis.size})
          </Button>
        </>
      }
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Nom ou courriel d'un compte partenaire…"
          aria-label="Rechercher un compte partenaire"
          className="pl-9"
        />
        {isFetching ? (
          <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : null}
      </div>
      <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
        {[...lignes].map(([id, libelle]) => (
          <li key={id}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl p-3 text-sm hover:bg-muted/50">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-primary"
                checked={choisis.has(id)}
                onChange={() =>
                  setChoisis((avant) => {
                    const suite = new Map(avant);
                    if (!suite.delete(id)) suite.set(id, libelle);
                    return suite;
                  })
                }
              />
              <span className="min-w-0 break-words">{libelle}</span>
            </label>
          </li>
        ))}
      </ul>
      {lignes.size === 0 && !isFetching ? (
        <p className="p-4 text-center text-sm text-muted-foreground">
          Aucun compte partenaire trouvé.
        </p>
      ) : null}
      <p className="mt-3 text-sm text-muted-foreground">
        Le compte n&apos;apparaît pas ? Donnez-lui d&apos;abord le rôle Partenaire dans
        la rubrique Utilisateurs.
      </p>
    </ConsoleDialogue>
  );
}
