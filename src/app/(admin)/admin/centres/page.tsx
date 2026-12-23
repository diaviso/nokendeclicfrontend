"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BookOpen,
  Check,
  ExternalLink,
  KeyRound,
  Link2,
  Loader2,
  Pencil,
  Plus,
  School,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConsoleHeader } from "@/components/admin/console-header";
import { ConsoleTable, type ColonneConsole } from "@/components/admin/console-table";
import {
  ConsolePastille,
  ConsoleSearch,
  ConsoleToolbar,
} from "@/components/admin/console-ui";
import {
  ConsoleAction,
  ConsoleActions,
  ConsoleDialogue,
  useConfirmation,
} from "@/components/admin/console-kit";
import { DialogueAccesCentre } from "@/components/admin/dialogue-acces-centre";
import { CLE_CENTRES, DialogueCentre } from "@/components/admin/dialogue-centre";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import {
  adminApi,
  centresApi,
  errorMessage,
  fileUrl,
  type CentrePourAdministration,
} from "@/lib/api";

const TEINTE = "var(--c-teal)";
const CLE = CLE_CENTRES;

/** « , 2 formations », ou rien. */
function pluriel(n: number, mot: string) {
  return n ? `, ${n} ${mot}${n > 1 ? "s" : ""}` : null;
}

function Logo({ url, grand }: { url?: string | null; grand?: boolean }) {
  const taille = grand ? "size-14 rounded-xl" : "size-9 rounded-lg";
  if (!url) {
    return (
      <span
        className={`grid ${taille} shrink-0 place-items-center border bg-muted/40 text-muted-foreground`}
      >
        <School className="size-4" aria-hidden />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fileUrl(url)}
      alt=""
      className={`${taille} shrink-0 border bg-background object-contain p-0.5`}
    />
  );
}

/* ------------------------------------------------- Formations reliées */

function DialogueFormations({
  centre,
  onFermer,
}: {
  centre: CentrePourAdministration;
  onFermer: () => void;
}) {
  const queryClient = useQueryClient();
  const [choisies, setChoisies] = useState(
    () => new Map(centre.formations.map((f) => [f.id, f.titre])),
  );
  const [recherche, setRecherche] = useState("");

  const { data, isFetching } = useQuery({
    queryKey: ["admin", "offres", "formations", recherche],
    queryFn: () =>
      adminApi.offres({ typeOffre: "FORMATION", search: recherche.trim(), limit: 50 }),
    placeholderData: (precedent) => precedent,
  });
  const offres = data?.data ?? [];

  const basculer = (id: number, titre: string) =>
    setChoisies((avant) => {
      const suite = new Map(avant);
      if (suite.has(id)) suite.delete(id);
      else suite.set(id, titre);
      return suite;
    });

  const enregistrer = useMutation({
    mutationFn: () => centresApi.definirFormations(centre.id, [...choisies.keys()]),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLE });
      toast.success("Formations du centre enregistrées");
      onFermer();
    },
    onError: (error) =>
      toast.error("Enregistrement impossible", { description: errorMessage(error) }),
  });

  return (
    <ConsoleDialogue
      onFermer={onFermer}
      icone={Link2}
      teinte={TEINTE}
      taille="lg"
      titre={`Formations de ${centre.nom}`}
      description="Cochez les offres de formation dispensées par ce centre. Le lien apparaît des deux côtés : sur la fiche du centre et sur chaque offre."
      pied={
        <>
          <span className="mr-auto hidden text-xs text-muted-foreground sm:block">
            {choisies.size} formation{choisies.size > 1 ? "s" : ""} sélectionnée
            {choisies.size > 1 ? "s" : ""}
          </span>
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
            Enregistrer ({choisies.size})
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border bg-muted/30 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Sélection
          </p>
          {choisies.size ? (
            <ul className="flex flex-wrap gap-1.5">
              {[...choisies].map(([id, titre]) => (
                <li
                  key={id}
                  className="flex max-w-full items-center gap-1 rounded-full border bg-background py-1 pl-3 pr-1 text-xs font-medium shadow-sm"
                >
                  <span className="truncate">{titre}</span>
                  <button
                    type="button"
                    aria-label={`Retirer ${titre}`}
                    onClick={() => basculer(id, titre)}
                    className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <X className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Aucune formation reliée.</p>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher une offre de formation…"
            aria-label="Rechercher une offre de formation"
            className="pl-9"
          />
          {isFetching ? (
            <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          ) : null}
        </div>

        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {offres.length === 0 ? (
            <li className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              Aucune offre de formation trouvée.
            </li>
          ) : (
            offres.map((offre) => {
              const coche = choisies.has(offre.id);
              return (
                <li key={offre.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors",
                      coche
                        ? "border-primary/40 bg-primary/[0.05]"
                        : "border-transparent hover:bg-muted/50",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                      checked={coche}
                      onChange={() => basculer(offre.id, offre.titre)}
                    />
                    <span className="min-w-0">
                      <span className="line-clamp-2 font-medium">{offre.titre}</span>
                      {offre.entreprise ? (
                        <span className="block text-xs text-muted-foreground">
                          {offre.entreprise}
                        </span>
                      ) : null}
                    </span>
                  </label>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </ConsoleDialogue>
  );
}

/* ----------------------------------------------------------------- Page */

export default function CentresConsolePage() {
  const queryClient = useQueryClient();
  const confirmer = useConfirmation();
  const [recherche, setRecherche] = useState("");
  const [edition, setEdition] = useState<{ centre: CentrePourAdministration | null } | null>(
    null,
  );
  const [acces, setAcces] = useState<CentrePourAdministration | null>(null);
  const [incomplets, setIncomplets] = useState(false);
  const [liaison, setLiaison] = useState<CentrePourAdministration | null>(null);

  const { data: centres = [], isLoading } = useQuery({
    queryKey: CLE,
    queryFn: centresApi.listerPourAdministration,
  });

  const supprimer = useMutation({
    mutationFn: (id: number) => centresApi.supprimer(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLE });
      toast.success("Centre supprimé");
    },
    onError: (error) =>
      toast.error("Suppression impossible", { description: errorMessage(error) }),
  });

  const filtres = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    return centres.filter(
      (centre) =>
        (!incomplets || centre.manquants.length > 0) &&
        [centre.nom, centre.sigle, centre.ville, centre.region, centre.domaines]
          .join(" ")
          .toLowerCase()
          .includes(terme),
    );
  }, [centres, recherche, incomplets]);

  const publies = centres.filter((c) => c.estPublie).length;
  const aCompleter = centres.filter((c) => c.manquants.length > 0).length;

  const colonnes: ColonneConsole<CentrePourAdministration>[] = [
    {
      cle: "nom",
      entete: "Centre",
      className: "w-auto",
      cellule: (centre) => (
        <div className="flex min-w-0 items-center gap-3">
          <Logo url={centre.logoUrl} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{centre.nom}</p>
            <p className="truncate text-xs text-muted-foreground">
              {[centre.ville, centre.region]
                .filter((v, i, tous) => v && tous.indexOf(v) === i)
                .join(", ") || "—"}
              {pluriel(centre.formations.length, "formation")}
              {pluriel(centre.gestionnaires.length, "compte")}
            </p>
          </div>
        </div>
      ),
    },
    {
      cle: "fiche",
      entete: "Fiche",
      className: "w-28",
      cellule: (centre) =>
        centre.manquants.length ? (
          <span title={`Il manque : ${centre.manquants.join(", ")}`}>
            <ConsolePastille
              libelle={`${centre.totalObligatoires - centre.manquants.length}/${centre.totalObligatoires}`}
              teinte="var(--c-amber)"
            />
          </span>
        ) : (
          <ConsolePastille libelle="Complète" teinte="var(--success)" />
        ),
    },
    {
      cle: "etat",
      entete: "État",
      className: "w-28",
      cellule: (centre) =>
        centre.estPublie ? (
          <ConsolePastille libelle="Publié" teinte="var(--success)" />
        ) : (
          <ConsolePastille libelle="Masqué" discret />
        ),
    },
    {
      cle: "actions",
      entete: "",
      align: "right",
      cellule: (centre) => (
        <ConsoleActions>
          <ConsoleAction
            libelle="Formations du centre"
            icone={Link2}
            onClick={() => setLiaison(centre)}
          />
          <ConsoleAction
            libelle="Comptes du centre"
            icone={KeyRound}
            onClick={() => setAcces(centre)}
          />
          {centre.estPublie ? (
            <ConsoleAction
              libelle="Voir la fiche publique"
              icone={ExternalLink}
              href={`/centres-formation/${centre.id}`}
              cible="_blank"
            />
          ) : null}
          <ConsoleAction
            libelle="Modifier"
            icone={Pencil}
            ton="primaire"
            onClick={() => setEdition({ centre })}
          />
          <ConsoleAction
            libelle="Supprimer"
            icone={Trash2}
            ton="danger"
            enCours={supprimer.isPending && supprimer.variables === centre.id}
            onClick={async () => {
              if (
                await confirmer({
                  titre: `Supprimer « ${centre.nom} » ?`,
                  message:
                    "Ses formations restent en ligne, simplement détachées du centre. Ses catalogues et ses statistiques sont effacés. Cette action est définitive.",
                  confirmer: "Supprimer",
                  danger: true,
                })
              ) {
                supprimer.mutate(centre.id);
              }
            }}
          />
        </ConsoleActions>
      ),
      className: "w-[13rem]",
    },
  ];

  return (
    <>
      <ConsoleHeader
        title="Centres de formation"
        icon={School}
        teinte={TEINTE}
        description="Les centres où se former, reliés aux offres de formation qu'ils dispensent. Dans la catégorie Formation, les membres choisissent entre les offres et les centres."
        mesures={[
          { label: "Centres", valeur: centres.length },
          { label: "Publiés", valeur: publies, teinte: "var(--success)" },
          { label: "Masqués", valeur: centres.length - publies },
          { label: "Fiches à compléter", valeur: aCompleter, teinte: "var(--c-amber)" },
        ]}
      />

      <ConsoleToolbar>
        <ConsoleSearch
          valeur={recherche}
          onChange={setRecherche}
          placeholder="Nom, ville, région, domaine…"
          label="Rechercher un centre de formation"
        />
        <Button
          variant={incomplets ? "default" : "outline"}
          aria-pressed={incomplets}
          className="rounded-xl"
          onClick={() => setIncomplets((v) => !v)}
        >
          À compléter ({aCompleter})
        </Button>
        <Button className="rounded-xl sm:ml-auto" onClick={() => setEdition({ centre: null })}>
          <Plus className="size-4" />
          Nouveau centre
        </Button>
      </ConsoleToolbar>

      <ConsoleTable
        lignes={filtres}
        colonnes={colonnes}
        cle={(centre) => centre.id}
        chargement={isLoading}
        rail={(centre) => (centre.estPublie ? "var(--success)" : undefined)}
        vide={
          <EmptyState
            icon={recherche ? BookOpen : School}
            couleur={TEINTE}
            title={recherche || incomplets ? "Aucun centre ne correspond" : "Aucun centre de formation"}
            description={
              recherche
                ? "Essayez sur le nom, la ville ou un domaine."
                : "Créez un premier centre, puis reliez-lui ses offres de formation."
            }
            action={
              recherche ? undefined : (
                <Button className="rounded-xl" onClick={() => setEdition({ centre: null })}>
                  <Plus className="size-4" />
                  Nouveau centre
                </Button>
              )
            }
          />
        }
      />

      {edition ? (
        <DialogueCentre
          key={edition.centre?.id ?? "nouveau"}
          centre={edition.centre}
          onFermer={() => setEdition(null)}
        />
      ) : null}
      {acces ? (
        <DialogueAccesCentre
          key={acces.id}
          centre={acces}
          onFermer={() => setAcces(null)}
        />
      ) : null}
      {liaison ? (
        <DialogueFormations
          key={liaison.id}
          centre={liaison}
          onFermer={() => setLiaison(null)}
        />
      ) : null}
    </>
  );
}
