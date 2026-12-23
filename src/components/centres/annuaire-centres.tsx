"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { BookOpenText, List, Loader2, LocateFixed, Map, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import {
  CLASSE_CARTE_CENTRE,
  ContenuCarteCentre,
} from "@/components/offres/carte-centre";
import type { CentreFormation } from "@/lib/api/centres";
import { distanceKm, formatDistance, type Position } from "@/lib/geographie";
import { cn } from "@/lib/utils";

const CarteCentres = dynamic(
  () => import("./carte-centres").then((m) => m.CarteCentres),
  { ssr: false, loading: () => <div className="h-[min(70dvh,36rem)] rounded-2xl border bg-muted" /> },
);

/**
 * Centres de formation, en liste ou sur une carte.
 *
 * Partagé entre la page publique et l'espace membre : les deux proposent les
 * mêmes centres, seuls les filtres placés au-dessus diffèrent.
 */
export function AnnuaireCentres({ centres }: { centres: CentreFormation[] }) {
  const t = useTranslations("centres");
  const locale = useLocale();
  const [vue, setVue] = useState<"liste" | "carte">("liste");
  const [avecCatalogue, setAvecCatalogue] = useState(false);
  const [selection, setSelection] = useState<number | null>(null);
  const [moi, setMoi] = useState<Position | null>(null);
  const [etat, setEtat] = useState<"repos" | "attente" | "refus">("repos");

  const catalogues = centres.some((c) => c._count?.catalogues);

  const affiches = useMemo(() => {
    const retenus = centres
      .filter((c) => !avecCatalogue || c._count?.catalogues)
      .map((centre) => ({
        centre,
        distance:
          moi && centre.latitude != null && centre.longitude != null
            ? distanceKm(moi, {
                latitude: centre.latitude,
                longitude: centre.longitude,
              })
            : null,
      }));
    return moi
      ? retenus.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
      : retenus;
  }, [centres, avecCatalogue, moi]);

  const points = useMemo(
    () =>
      affiches.flatMap(({ centre: { id, nom, latitude, longitude } }) =>
        latitude != null && longitude != null
          ? [{ id, nom, latitude, longitude }]
          : [],
      ),
    [affiches],
  );
  const choisi = affiches.find((a) => a.centre.id === selection);

  const localiser = () => {
    if (moi) {
      setMoi(null);
      return;
    }
    if (!navigator.geolocation) {
      setEtat("refus");
      return;
    }
    setEtat("attente");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setMoi({ latitude: coords.latitude, longitude: coords.longitude });
        setEtat("repos");
      },
      () => setEtat("refus"),
      { timeout: 15_000, maximumAge: 5 * 60_000 },
    );
  };

  const carteDe = ({ centre, distance }: (typeof affiches)[number]) => (
    <Link href={`/centres-formation/${centre.id}`} className={CLASSE_CARTE_CENTRE}>
      <ContenuCarteCentre
        centre={centre}
        formations={t("formations", { n: centre._count?.formations ?? 0 })}
        catalogues={
          centre._count?.catalogues
            ? t("catalogues", { n: centre._count.catalogues })
            : undefined
        }
        distance={
          distance == null
            ? undefined
            : t("aDistance", { distance: formatDistance(distance, locale) })
        }
      />
    </Link>
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label={t("affichage")}
          className="flex gap-1 rounded-xl bg-muted/60 p-1"
        >
          {(
            [
              ["liste", List],
              ["carte", Map],
            ] as const
          ).map(([valeur, Icone]) => (
            <button
              key={valeur}
              type="button"
              aria-pressed={vue === valeur}
              onClick={() => setVue(valeur)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
                vue === valeur
                  ? "bg-card font-semibold shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icone className="size-4" aria-hidden />
              {t(valeur)}
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant={moi ? "default" : "outline"}
          className="h-11 rounded-xl"
          disabled={etat === "attente"}
          onClick={localiser}
        >
          {etat === "attente" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : moi ? (
            <X className="size-4" />
          ) : (
            <LocateFixed className="size-4" />
          )}
          {etat === "attente"
            ? t("localisation")
            : moi
              ? t("retirerPosition")
              : t("autourDeMoi")}
        </Button>
        {catalogues ? (
          <Button
            type="button"
            variant={avecCatalogue ? "default" : "outline"}
            aria-pressed={avecCatalogue}
            className="h-11 rounded-xl"
            onClick={() => setAvecCatalogue((v) => !v)}
          >
            <BookOpenText className="size-4" />
            {t("avecCatalogue")}
          </Button>
        ) : null}
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground empty:hidden">
        {etat === "refus" ? t("positionRefusee") : moi ? t("positionPrivee") : null}
      </p>

      {vue === "carte" ? (
        <div className="mt-3 space-y-3">
          <div className="relative">
            <CarteCentres
              points={points}
              moi={moi}
              selection={selection}
              onSelection={setSelection}
              className="h-[min(70dvh,36rem)]"
            />
            {choisi ? (
              <div className="absolute inset-x-3 bottom-7 z-10 sm:left-auto sm:w-96">
                <button
                  type="button"
                  onClick={() => setSelection(null)}
                  aria-label={t("fermer")}
                  className="absolute right-2 top-2 z-10 grid size-9 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
                <div className="[&>a]:shadow-xl [&_h2]:pr-8">{carteDe(choisi)}</div>
              </div>
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground">
            {t("carteAide")}
            {points.length < affiches.length
              ? ` ${t("sansPosition", { n: affiches.length - points.length })}`
              : null}
          </p>
        </div>
      ) : affiches.length === 0 ? (
        <EmptyState icon={BookOpenText} title={t("aucunCatalogue")} />
      ) : (
        <ul className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {affiches.map((affiche) => (
            <li key={affiche.centre.id}>{carteDe(affiche)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
