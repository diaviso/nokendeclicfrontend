import { School } from "lucide-react";
import { styleType } from "@/lib/type-offre";
import type { TypeOffreDef } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Ce que vise une pastille : tout, l'annuaire des centres, ou un type d'offre. */
export type CiblePastille =
  | { genre: "tous" }
  | { genre: "centres" }
  | { genre: "type"; code: string; actif: boolean };

interface ProprietesPastille {
  className: string;
  style?: React.CSSProperties;
  "aria-current"?: "page";
  children: React.ReactNode;
}

const BASE =
  "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring/60";
const NEUTRE =
  "bg-card font-medium text-muted-foreground hover:border-foreground/25 hover:text-foreground";

/**
 * Types d'offres en pastilles, avec les centres de formation sur la même ligne.
 *
 * Les centres ne sont pas un type d'offre : leur pastille est teintée même au
 * repos, et placée juste après « Tous » pour rester visible sur téléphone, où
 * la rangée défile horizontalement.
 *
 * Le rendu est laissé à l'appelant : pages publiques (liens localisés) et
 * application (boutons d'état) s'en servent.
 */
export function PastillesTypes({
  types,
  typeActif,
  centresActifs = false,
  libelles,
  rendre,
  className,
}: {
  types: TypeOffreDef[];
  typeActif?: string;
  centresActifs?: boolean;
  libelles: { groupe: string; tous: string; centres: string };
  rendre: (cible: CiblePastille, props: ProprietesPastille) => React.ReactNode;
  className?: string;
}) {
  const tousActif = !centresActifs && !typeActif;

  return (
    <nav
      aria-label={libelles.groupe}
      className={cn(
        "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0",
        className,
      )}
    >
      <span className="contents">
        {rendre(
          { genre: "tous" },
          {
            className: cn(
              BASE,
              tousActif
                ? "border-foreground/15 bg-foreground font-medium text-background"
                : NEUTRE,
            ),
            "aria-current": tousActif ? "page" : undefined,
            children: libelles.tous,
          },
        )}
      </span>

      <span className="contents">
        {rendre(
          { genre: "centres" },
          {
            className: cn(
              BASE,
              "border-primary font-bold",
              centresActifs
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-primary/10 text-primary shadow-sm hover:bg-primary/20",
            ),
            "aria-current": centresActifs ? "page" : undefined,
            children: (
              <>
                <School className="size-4.5" aria-hidden />
                {libelles.centres}
              </>
            ),
          },
        )}
      </span>

      {types.map((type) => {
        const { teinte, icone: Icone } = styleType(type);
        const actif = !centresActifs && typeActif === type.code;
        return (
          <span key={type.id} className="contents">
            {rendre(
              { genre: "type", code: type.code, actif },
              {
                className: cn(
                  BASE,
                  actif ? "font-medium text-white shadow-sm" : NEUTRE,
                ),
                style: actif
                  ? { background: teinte, borderColor: teinte }
                  : undefined,
                "aria-current": actif ? "page" : undefined,
                children: (
                  <>
                    <Icone
                      className="size-4"
                      style={actif ? undefined : { color: teinte }}
                      aria-hidden
                    />
                    {type.libelle}
                  </>
                ),
              },
            )}
          </span>
        );
      })}
    </nav>
  );
}
