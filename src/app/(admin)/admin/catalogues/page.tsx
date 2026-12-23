"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpenText, Check, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ConsoleHeader } from "@/components/admin/console-header";
import {
  ConsoleFiltre,
  ConsoleSearch,
  ConsoleToolbar,
} from "@/components/admin/console-ui";
import {
  ConsoleAction,
  ConsoleActions,
  ConsoleChamp,
  ConsoleDialogue,
  useConfirmation,
} from "@/components/admin/console-kit";
import { DialogueCatalogue } from "@/components/centres/dialogue-catalogue";
import {
  VignetteCatalogue,
  natureCatalogue,
} from "@/components/centres/vignette-catalogue";
import { PastilleModeration } from "@/components/partenaire/statut-moderation";
import { EmptyState } from "@/components/shared/empty-state";
import { CLE_CATALOGUES } from "@/components/admin/use-console-a-traiter";
import {
  centresApi,
  errorMessage,
  fileUrl,
  type CatalogueAModerer,
} from "@/lib/api";
import { formatFileSize, formatNumber, formatRelative, fullName } from "@/lib/format";
import type { StatutModeration } from "@/lib/types";

const TEINTE = "var(--c-rose)";

/** Catalogues des centres : relecture des dépôts, et publication directe. */
export default function CataloguesPage() {
  const queryClient = useQueryClient();
  const confirmer = useConfirmation();
  const [statut, setStatut] = useState<StatutModeration | "">("");
  const [recherche, setRecherche] = useState("");
  const [aRefuser, setARefuser] = useState<CatalogueAModerer | null>(null);
  const [motif, setMotif] = useState("");
  const [depot, setDepot] = useState(false);
  const [centreId, setCentreId] = useState("");

  const { data: catalogues = [], isLoading } = useQuery({
    queryKey: CLE_CATALOGUES,
    queryFn: centresApi.catalogues,
  });
  const { data: centres = [] } = useQuery({
    queryKey: ["admin", "centres"],
    queryFn: centresApi.listerPourAdministration,
    enabled: depot,
  });

  const rafraichir = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: CLE_CATALOGUES }),
      queryClient.invalidateQueries({ queryKey: ["admin", "centres"] }),
    ]);

  const fermerRefus = () => {
    setARefuser(null);
    setMotif("");
  };

  const moderer = useMutation({
    mutationFn: ({
      id,
      ...decision
    }: {
      id: number;
      statut: "PUBLIEE" | "REFUSEE";
      motif?: string;
    }) => centresApi.modererCatalogue(id, decision),
    onSuccess: async (_, { statut: decision }) => {
      await rafraichir();
      fermerRefus();
      toast.success(
        decision === "PUBLIEE" ? "Catalogue publié" : "Catalogue refusé",
        { description: "Le centre en est prévenu." },
      );
    },
    onError: (error) =>
      toast.error("Décision impossible", { description: errorMessage(error) }),
  });

  const supprimer = useMutation({
    mutationFn: centresApi.supprimerCatalogue,
    onSuccess: async () => {
      await rafraichir();
      toast.success("Catalogue supprimé");
    },
    onError: (error) =>
      toast.error("Suppression impossible", { description: errorMessage(error) }),
  });

  const compte = (s: StatutModeration) =>
    catalogues.filter((c) => c.statut === s).length;

  const affiches = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    const rang = (c: CatalogueAModerer) => (c.statut === "EN_ATTENTE" ? 0 : 1);
    return catalogues
      .filter(
        (c) =>
          (!statut || c.statut === statut) &&
          (!terme || `${c.titre} ${c.centre.nom}`.toLowerCase().includes(terme)),
      )
      .sort((a, b) => rang(a) - rang(b));
  }, [catalogues, statut, recherche]);

  return (
    <>
      <ConsoleHeader
        title="Catalogues"
        icon={BookOpenText}
        teinte={TEINTE}
        description="Catalogues et brochures des centres de formation. Un dépôt fait par un centre reste invisible du public tant que vous ne l'avez pas validé."
        mesures={[
          { label: "en attente", valeur: compte("EN_ATTENTE"), teinte: "var(--c-amber)" },
          { label: "en ligne", valeur: compte("PUBLIEE"), teinte: "var(--success)" },
          { label: "refusés", valeur: compte("REFUSEE") },
          {
            label: "ouvertures",
            valeur: catalogues.reduce((somme, c) => somme + c.ouvertures, 0),
            teinte: TEINTE,
          },
        ]}
      />

      <ConsoleToolbar>
        <ConsoleSearch
          valeur={recherche}
          onChange={setRecherche}
          placeholder="Titre ou centre…"
          label="Rechercher un catalogue"
        />
        <ConsoleFiltre<StatutModeration | "">
          label="État"
          valeur={statut}
          onChange={setStatut}
          options={[
            { valeur: "", libelle: "Tous" },
            { valeur: "EN_ATTENTE", libelle: "À valider", compte: compte("EN_ATTENTE") },
            { valeur: "PUBLIEE", libelle: "En ligne" },
            { valeur: "REFUSEE", libelle: "Refusés" },
          ]}
        />
        <Button className="rounded-xl sm:ml-auto" onClick={() => setDepot(true)}>
          <Plus className="size-4" />
          Publier un catalogue
        </Button>
      </ConsoleToolbar>

      {isLoading ? (
        <div className="shimmer h-64 rounded-2xl bg-muted" aria-label="Chargement" />
      ) : affiches.length === 0 ? (
        <EmptyState
          icon={BookOpenText}
          couleur={TEINTE}
          title={catalogues.length ? "Aucun catalogue ne correspond" : "Aucun catalogue"}
          description={
            catalogues.length
              ? "Changez l'état ou la recherche."
              : "Publiez-en un au nom d'un centre, ou reliez un compte partenaire à son centre pour qu'il dépose les siens."
          }
        />
      ) : (
        <ul className="space-y-3">
          {affiches.map((catalogue) => {
            const enCours = moderer.isPending && moderer.variables.id === catalogue.id;
            return (
              <li
                key={catalogue.id}
                className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 gap-4">
                  <VignetteCatalogue catalogue={catalogue} />
                  <div className="min-w-0">
                    <a
                      href={fileUrl(catalogue.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="line-clamp-2 font-bold hover:text-primary hover:underline"
                    >
                      {catalogue.titre}
                    </a>
                    <p className="text-sm">
                      {catalogue.centre.nom}
                      {catalogue.centre.estPublie ? null : " (centre masqué)"}
                    </p>
                    {catalogue.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {catalogue.description}
                      </p>
                    ) : null}
                    <p className="mb-2 mt-1 text-xs text-muted-foreground">
                      {natureCatalogue(catalogue.type)}, {formatFileSize(catalogue.taille)},
                      déposé {formatRelative(catalogue.updatedAt)}
                      {catalogue.deposePar ? ` par ${fullName(catalogue.deposePar)}` : null}
                      {catalogue.statut === "PUBLIEE"
                        ? `, ouvert ${formatNumber(catalogue.ouvertures)} fois`
                        : null}
                    </p>
                    <PastilleModeration statut={catalogue.statut} />
                    {catalogue.motifRefus ? (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Motif : {catalogue.motifRefus}
                      </p>
                    ) : null}
                  </div>
                </div>
                <ConsoleActions className="flex-wrap gap-2">
                  {catalogue.statut !== "PUBLIEE" ? (
                    <Button
                      size="sm"
                      className="rounded-lg"
                      disabled={enCours}
                      onClick={() =>
                        moderer.mutate({ id: catalogue.id, statut: "PUBLIEE" })
                      }
                    >
                      {enCours ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Check className="size-4" />
                      )}
                      Publier
                    </Button>
                  ) : null}
                  {catalogue.statut !== "REFUSEE" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-lg"
                      disabled={enCours}
                      onClick={() => setARefuser(catalogue)}
                    >
                      <X className="size-4" />
                      {catalogue.statut === "PUBLIEE" ? "Retirer du public" : "Refuser"}
                    </Button>
                  ) : null}
                  <ConsoleAction
                    libelle="Supprimer"
                    icone={Trash2}
                    ton="danger"
                    enCours={supprimer.isPending && supprimer.variables === catalogue.id}
                    onClick={async () => {
                      if (
                        await confirmer({
                          titre: `Supprimer « ${catalogue.titre} » ?`,
                          message:
                            "Le fichier est effacé définitivement. Pour le masquer sans le perdre, refusez-le plutôt.",
                          confirmer: "Supprimer",
                          danger: true,
                        })
                      ) {
                        supprimer.mutate(catalogue.id);
                      }
                    }}
                  />
                </ConsoleActions>
              </li>
            );
          })}
        </ul>
      )}

      {depot ? (
        <DialogueCatalogue
          titre="Publier un catalogue"
          description="Au nom d'un centre. Il est en ligne aussitôt."
          valider="Publier"
          pret={Boolean(centreId)}
          prealable={
            <ConsoleChamp id="catalogue-centre" libelle="Centre" requis>
              <select
                id="catalogue-centre"
                value={centreId}
                onChange={(e) => setCentreId(e.target.value)}
                className="h-10 w-full rounded-xl border bg-background px-3 text-sm"
              >
                <option value="">Choisir un centre…</option>
                {centres.map((centre) => (
                  <option key={centre.id} value={centre.id}>
                    {centre.nom}
                  </option>
                ))}
              </select>
            </ConsoleChamp>
          }
          envoyer={(envoi) => centresApi.publierCatalogue(Number(centreId), envoi)}
          onEnvoye={async () => {
            await rafraichir();
            toast.success("Catalogue publié");
          }}
          onFermer={() => {
            setDepot(false);
            setCentreId("");
          }}
        />
      ) : null}

      {aRefuser ? (
        <ConsoleDialogue
          onFermer={fermerRefus}
          icone={X}
          teinte="var(--destructive)"
          titre={
            aRefuser.statut === "PUBLIEE"
              ? "Retirer ce catalogue du public ?"
              : "Refuser ce catalogue ?"
          }
          description={`« ${aRefuser.titre} », ${aRefuser.centre.nom}. Le centre pourra le corriger et le soumettre à nouveau.`}
          onSubmit={() =>
            motif.trim().length >= 5 &&
            moderer.mutate({ id: aRefuser.id, statut: "REFUSEE", motif: motif.trim() })
          }
          pied={
            <>
              <Button type="button" variant="ghost" className="rounded-lg" onClick={fermerRefus}>
                Annuler
              </Button>
              <Button
                type="submit"
                variant="destructive"
                className="rounded-lg"
                disabled={moderer.isPending || motif.trim().length < 5}
              >
                Confirmer et prévenir le centre
              </Button>
            </>
          }
        >
          <ConsoleChamp
            id="motif-catalogue"
            libelle="Motif"
            requis
            aide="Le centre le reçoit tel quel : dites ce qu'il doit corriger."
          >
            <Textarea
              id="motif-catalogue"
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              rows={4}
              maxLength={500}
              autoFocus
              placeholder="Ex. : les tarifs indiqués datent de 2024."
            />
          </ConsoleChamp>
        </ConsoleDialogue>
      ) : null}
    </>
  );
}
