import { BookOpenText, CalendarDays, Eye, Users } from "lucide-react";
import { GrapheMois } from "./graphe-mois";
import { ConsoleChiffre } from "@/components/admin/console-kit";
import type { StatistiquesCentre } from "@/lib/api/centres";
import { formatDate, formatNumber } from "@/lib/format";

/** Visibilité d'un centre : la même vue pour lui et pour l'administration. */
export function StatistiquesDuCentre({ stats }: { stats: StatistiquesCentre }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <ConsoleChiffre
          libelle="Consultations de la fiche"
          valeur={stats.total}
          icone={Eye}
          teinte="var(--c-teal)"
          note={
            stats.derniere ? `Dernière : ${formatDate(stats.derniere)}` : undefined
          }
        />
        <ConsoleChiffre
          libelle="Visiteurs uniques"
          valeur={stats.uniques}
          icone={Users}
          teinte="var(--c-blue)"
          note={
            stats.membres
              ? `dont ${formatNumber(stats.membres)} avec un compte Noken`
              : undefined
          }
        />
        <ConsoleChiffre
          libelle="Consultations ce mois-ci"
          valeur={stats.moisEnCours}
          icone={CalendarDays}
          teinte="var(--c-amber)"
          note={`Mois précédent : ${formatNumber(stats.moisPrecedent)}`}
        />
        <ConsoleChiffre
          libelle="Ouvertures des catalogues"
          valeur={stats.catalogues.ouvertures}
          icone={BookOpenText}
          teinte="var(--c-rose)"
          note={`En ligne : ${formatNumber(stats.catalogues.publies)}`}
        />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold">Consultations par mois</h3>
        <GrapheMois mois={stats.parMois} />
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {stats.suiviDepuis
          ? `Mesure en service depuis le ${formatDate(stats.suiviDepuis)}. `
          : "La mesure commence avec la première visite. "}
        Une même personne n&apos;est recomptée qu&apos;après 30 minutes. Ni
        l&apos;équipe Noken, ni les comptes du centre, ni les robots ne sont comptés.
      </p>
    </div>
  );
}
