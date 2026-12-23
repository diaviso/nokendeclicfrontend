"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BarChart3,
  BookOpenText,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  Pencil,
  Plus,
  School,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ConsoleAction,
  ConsoleActions,
  ConsolePanneau,
  useConfirmation,
} from "@/components/admin/console-kit";
import { DialogueCatalogue } from "@/components/centres/dialogue-catalogue";
import { StatistiquesDuCentre } from "@/components/centres/statistiques-centre";
import {
  VignetteCatalogue,
  natureCatalogue,
} from "@/components/centres/vignette-catalogue";
import { PastilleModeration } from "@/components/partenaire/statut-moderation";
import { centresApi, errorMessage, fileUrl, type Catalogue } from "@/lib/api";
import { formatFileSize, formatNumber } from "@/lib/format";

const CLE = ["partenaire", "centre"] as const;

/**
 * Espace d'un centre de formation : sa visibilité, ses catalogues, sa fiche.
 *
 * Aucun identifiant de centre ne figure ici ni dans les appels : le serveur
 * le lit sur le compte connecté. Un centre ne peut pas ouvrir l'espace d'un
 * autre.
 */
export default function MonCentrePage() {
  const queryClient = useQueryClient();
  const confirmer = useConfirmation();
  const [depot, setDepot] = useState<{ catalogue?: Catalogue } | null>(null);

  const { data: centre, isLoading } = useQuery({
    queryKey: CLE,
    queryFn: centresApi.monCentre,
  });
  const { data: stats } = useQuery({
    queryKey: [...CLE, "statistiques"],
    queryFn: centresApi.mesStatistiques,
    enabled: Boolean(centre),
  });

  const retirer = useMutation({
    mutationFn: centresApi.retirerCatalogue,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLE });
      toast.success("Catalogue retiré");
    },
    onError: (error) =>
      toast.error("Retrait impossible", { description: errorMessage(error) }),
  });

  if (isLoading) {
    return <div className="shimmer h-40 rounded-3xl bg-muted" aria-label="Chargement" />;
  }
  if (!centre) {
    return (
      <EmptyState
        icon={School}
        title="Aucun centre relié à votre compte"
        description="Si vous représentez un centre de formation référencé sur Noken, demandez à l'équipe de relier votre compte à sa fiche."
        action={
          <Button className="rounded-xl" render={<Link href="/feedback" />}>
            Écrire à l&apos;équipe
          </Button>
        }
      />
    );
  }

  const remplis = centre.totalObligatoires - centre.manquants.length;

  return (
    <>
      <PageHeader
        title={centre.nom}
        surtitre="Mon centre"
        icon={School}
        description={
          centre.estPublie
            ? "Votre fiche est en ligne. Suivez sa visibilité et déposez vos catalogues."
            : "Votre fiche n'est pas encore en ligne : l'équipe Noken la publiera une fois complète."
        }
        actions={
          centre.estPublie ? (
            <Button
              variant="outline"
              className="rounded-xl bg-background/70"
              render={<Link href={`/centres-formation/${centre.id}`} />}
            >
              <ExternalLink className="size-4" />
              Voir ma fiche
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <ConsolePanneau
          titre="Catalogues et brochures"
          description="Relus par l'équipe Noken avant d'être visibles."
          icone={BookOpenText}
          teinte="var(--c-rose)"
          actions={
            <Button size="sm" className="rounded-lg" onClick={() => setDepot({})}>
              <Plus className="size-4" />
              Déposer
            </Button>
          }
        >
          {centre.catalogues.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Aucun catalogue pour l&apos;instant. Déposez votre brochure en PDF, Word
              ou image : les jeunes la trouveront sur votre fiche.
            </p>
          ) : (
            <ul className="divide-y">
              {centre.catalogues.map((catalogue) => (
                <li key={catalogue.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <VignetteCatalogue catalogue={catalogue} />
                  <div className="min-w-0 flex-1">
                    <a
                      href={fileUrl(catalogue.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="line-clamp-2 font-semibold hover:text-primary hover:underline"
                    >
                      {catalogue.titre}
                    </a>
                    <p className="mb-2 text-xs text-muted-foreground">
                      {natureCatalogue(catalogue.type)}, {formatFileSize(catalogue.taille)}
                      {catalogue.statut === "PUBLIEE"
                        ? `, ouvert ${formatNumber(catalogue.ouvertures)} fois`
                        : null}
                    </p>
                    <PastilleModeration statut={catalogue.statut} />
                    {catalogue.motifRefus ? (
                      <p className="mt-2 rounded-xl bg-muted/60 px-3 py-2 text-sm">
                        <span className="font-semibold">Motif : </span>
                        {catalogue.motifRefus}
                      </p>
                    ) : null}
                  </div>
                  <ConsoleActions className="self-start">
                    <ConsoleAction
                      libelle="Modifier"
                      icone={Pencil}
                      ton="primaire"
                      onClick={() => setDepot({ catalogue })}
                    />
                    <ConsoleAction
                      libelle="Retirer"
                      icone={Trash2}
                      ton="danger"
                      enCours={retirer.isPending && retirer.variables === catalogue.id}
                      onClick={async () => {
                        if (
                          await confirmer({
                            titre: `Retirer « ${catalogue.titre} » ?`,
                            message:
                              "Le fichier est supprimé et disparaît de votre fiche. Cette action est définitive.",
                            confirmer: "Retirer",
                            danger: true,
                          })
                        ) {
                          retirer.mutate(catalogue.id);
                        }
                      }}
                    />
                  </ConsoleActions>
                </li>
              ))}
            </ul>
          )}
        </ConsolePanneau>

        <ConsolePanneau titre="Visibilité de votre fiche" icone={BarChart3} teinte="var(--c-teal)">
          {stats ? (
            <StatistiquesDuCentre stats={stats} />
          ) : (
            <div className="shimmer h-72 rounded-xl bg-muted" />
          )}
        </ConsolePanneau>

        <ConsolePanneau
          titre="Fiche d'identification"
          description={`${remplis} informations obligatoires renseignées sur ${centre.totalObligatoires}`}
          icone={ClipboardList}
          teinte="var(--c-amber)"
        >
          {centre.manquants.length === 0 ? (
            <p className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="size-5 text-[var(--success)]" aria-hidden />
              Votre fiche est complète.
            </p>
          ) : (
            <>
              <p className="text-sm">Il manque :</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {centre.manquants.map((champ) => (
                  <li key={champ} className="rounded-full bg-muted px-3 py-1 text-sm">
                    {champ}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-4 text-sm text-muted-foreground">
            La fiche est tenue par l&apos;équipe Noken. Pour la compléter ou la
            corriger,{" "}
            <Link href="/feedback" className="font-semibold text-primary hover:underline">
              envoyez-lui un message
            </Link>
            .
          </p>
        </ConsolePanneau>

        <ConsolePanneau
          titre="Formations"
          description="Celles que vous publiez paraissent sur votre fiche."
          icone={GraduationCap}
          teinte="var(--c-emerald)"
        >
          <p className="text-sm">
            {centre._count?.formations
              ? `${formatNumber(centre._count.formations)} en ligne.`
              : "Aucune formation en ligne pour le moment."}
          </p>
          <Button
            variant="outline"
            className="mt-4 rounded-xl"
            render={<Link href="/partenaire/offres/nouvelle" />}
          >
            <Plus className="size-4" />
            Publier une formation
          </Button>
        </ConsolePanneau>
      </div>

      {depot ? (
        <DialogueCatalogue
          key={depot.catalogue?.id ?? "nouveau"}
          catalogue={depot.catalogue}
          titre={depot.catalogue ? "Modifier le catalogue" : "Déposer un catalogue"}
          description={
            depot.catalogue
              ? "Après modification, il repasse en relecture avant de revenir en ligne."
              : "L'équipe Noken le relit, puis il paraît sur votre fiche."
          }
          valider="Envoyer pour validation"
          envoyer={(envoi) => centresApi.deposerCatalogue(envoi, depot.catalogue?.id)}
          onEnvoye={async () => {
            await queryClient.invalidateQueries({ queryKey: CLE });
            toast.success("Catalogue envoyé", {
              description: "Vous serez prévenu dès qu'il sera relu.",
            });
          }}
          onFermer={() => setDepot(null)}
        />
      ) : null}
    </>
  );
}
