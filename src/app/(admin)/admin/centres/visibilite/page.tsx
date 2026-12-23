"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, Eye, Loader2, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConsoleHeader } from "@/components/admin/console-header";
import { ConsoleTable, type ColonneConsole } from "@/components/admin/console-table";
import {
  ConsoleFiltre,
  ConsoleSearch,
  ConsoleToolbar,
} from "@/components/admin/console-ui";
import { ConsoleDialogue, ConsolePanneau } from "@/components/admin/console-kit";
import { EmptyState } from "@/components/shared/empty-state";
import { GrapheMois } from "@/components/centres/graphe-mois";
import { StatistiquesDuCentre } from "@/components/centres/statistiques-centre";
import {
  centresApi,
  errorMessage,
  exportsApi,
  telechargerFichier,
  type VisibiliteCentre,
} from "@/lib/api";
import { formatDate, formatNumber } from "@/lib/format";

const TEINTE = "var(--c-teal)";
type Periode = "0" | "30" | "90" | "365";

function DetailCentre({
  centre,
  onFermer,
}: {
  centre: VisibiliteCentre;
  onFermer: () => void;
}) {
  const { data: stats } = useQuery({
    queryKey: ["admin", "centres", centre.id, "statistiques"],
    queryFn: () => centresApi.statistiques(centre.id),
  });
  return (
    <ConsoleDialogue
      onFermer={onFermer}
      icone={Eye}
      teinte={TEINTE}
      taille="lg"
      titre={centre.nom}
      description="Les mêmes chiffres que ceux que le centre voit dans son espace."
    >
      {stats ? (
        <StatistiquesDuCentre stats={stats} />
      ) : (
        <div className="shimmer h-80 rounded-xl bg-muted" />
      )}
    </ConsoleDialogue>
  );
}

/** Visibilité comparée des centres, à partager avec eux et avec les bailleurs. */
export default function VisibiliteCentresPage() {
  const [periode, setPeriode] = useState<Periode>("0");
  const [recherche, setRecherche] = useState("");
  const [detail, setDetail] = useState<VisibiliteCentre | null>(null);
  const [exportEnCours, setExportEnCours] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "centres", "visibilite", periode],
    queryFn: () => centresApi.visibilite(Number(periode)),
    placeholderData: (precedent) => precedent,
  });

  const lignes = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    return (data?.centres ?? []).filter((c) =>
      `${c.nom} ${c.ville ?? ""} ${c.departement ?? ""}`.toLowerCase().includes(terme),
    );
  }, [data, recherche]);

  async function exporter() {
    setExportEnCours(true);
    try {
      telechargerFichier(
        await exportsApi.telecharger("centres", { jours: Number(periode) }),
        `noken-centres-formation-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
    } catch (erreur) {
      toast.error("Export impossible", { description: errorMessage(erreur) });
    } finally {
      setExportEnCours(false);
    }
  }

  const nombre = (
    cle: "consultations" | "uniques" | "catalogues" | "ouvertures",
    entete: string,
    secondaire?: boolean,
  ): ColonneConsole<VisibiliteCentre> => ({
    cle,
    entete,
    align: "right",
    secondaire,
    cellule: (c) => <span className="tabular-nums">{formatNumber(c[cle])}</span>,
  });

  const colonnes: ColonneConsole<VisibiliteCentre>[] = [
    {
      cle: "nom",
      entete: "Centre",
      className: "w-[38%]",
      cellule: (c) => (
        <div className="min-w-0">
          <p className="truncate font-semibold">{c.nom}</p>
          <p className="truncate text-xs text-muted-foreground">
            {[c.ville, c.estPublie ? null : "masqué"].filter(Boolean).join(", ") || "—"}
          </p>
        </div>
      ),
    },
    nombre("consultations", "Consultations"),
    nombre("uniques", "Visiteurs uniques"),
    nombre("catalogues", "Catalogues", true),
    nombre("ouvertures", "Ouvertures", true),
    {
      cle: "derniere",
      entete: "Dernière",
      secondaire: true,
      cellule: (c) => (
        <span className="text-xs text-muted-foreground">
          {c.derniere ? formatDate(c.derniere) : "—"}
        </span>
      ),
    },
  ];

  return (
    <>
      <ConsoleHeader
        title="Visibilité des centres"
        icon={Eye}
        teinte={TEINTE}
        description={
          data?.bilan.suiviDepuis
            ? `Combien de personnes lisent la fiche de chaque centre. Mesure en service depuis le ${formatDate(data.bilan.suiviDepuis)}.`
            : "Combien de personnes lisent la fiche de chaque centre. La mesure commence avec la première visite."
        }
        mesures={
          data
            ? [
                { label: "consultations", valeur: data.bilan.consultations, teinte: TEINTE },
                { label: "visiteurs uniques", valeur: data.bilan.uniques },
                {
                  label: "centres consultés",
                  valeur: data.centres.filter((c) => c.consultations).length,
                },
              ]
            : undefined
        }
        actions={
          <Button
            variant="outline"
            className="rounded-xl"
            disabled={exportEnCours}
            onClick={() => void exporter()}
          >
            {exportEnCours ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            Exporter en Excel
          </Button>
        }
      />

      {data ? (
        <ConsolePanneau
          titre="Consultations par mois, tous centres"
          teinte={TEINTE}
          className="mb-6"
        >
          <GrapheMois mois={data.parMois} teinte={TEINTE} />
        </ConsolePanneau>
      ) : null}

      <ConsoleToolbar>
        <ConsoleSearch
          valeur={recherche}
          onChange={setRecherche}
          placeholder="Centre, commune…"
          label="Rechercher un centre"
        />
        <ConsoleFiltre<Periode>
          label="Période"
          valeur={periode}
          onChange={setPeriode}
          options={[
            { valeur: "0", libelle: "Tout" },
            { valeur: "30", libelle: "30 j" },
            { valeur: "90", libelle: "3 mois" },
            { valeur: "365", libelle: "1 an" },
          ]}
        />
      </ConsoleToolbar>

      <ConsoleTable
        lignes={lignes}
        colonnes={colonnes}
        cle={(c) => c.id}
        chargement={isLoading}
        onLigneClick={setDetail}
        rail={(c) => (c.consultations ? TEINTE : undefined)}
        vide={<EmptyState icon={School} couleur={TEINTE} title="Aucun centre ne correspond" />}
      />

      {detail ? (
        <DetailCentre key={detail.id} centre={detail} onFermer={() => setDetail(null)} />
      ) : null}
    </>
  );
}
