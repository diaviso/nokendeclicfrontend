"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as CarteLeaflet } from "leaflet";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import type { Position } from "@/lib/geographie";
import { cn } from "@/lib/utils";

export interface PointCarte extends Position {
  id: number;
  nom: string;
}

/** Deux repères plus proches que cela, en pixels, se confondent sous le doigt. */
const ECART_MINIMAL = 38;

const REPERE =
  '<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true"><path d="M16 39S3 24.4 3 15a13 13 0 0 1 26 0c0 9.4-13 24-13 24Z" fill="currentColor" stroke="#fff" stroke-width="2"/><circle cx="16" cy="15" r="5" fill="#fff"/></svg>';

/** Rassemble les points qui se chevauchent à l'échelle affichée. */
function regrouper(points: PointCarte[], carte: CarteLeaflet) {
  const groupes: { x: number; y: number; points: PointCarte[] }[] = [];
  for (const point of points) {
    const { x, y } = carte.latLngToLayerPoint([point.latitude, point.longitude]);
    const voisin = groupes.find((g) => Math.hypot(g.x - x, g.y - y) < ECART_MINIMAL);
    if (voisin) voisin.points.push(point);
    else groupes.push({ x, y, points: [point] });
  }
  return groupes.map((groupe) => groupe.points);
}

/**
 * Carte OpenStreetMap. Leaflet est chargé à l'affichage, jamais dans le paquet
 * commun : seuls ceux qui ouvrent une carte le téléchargent.
 */
export function CarteCentres({
  points,
  moi,
  selection,
  onSelection,
  className,
}: {
  points: PointCarte[];
  /** Position du visiteur, s'il l'a demandée. */
  moi?: Position | null;
  selection?: number | null;
  /** Absent : carte d'un seul lieu, sans interaction sur le repère. */
  onSelection?: (id: number) => void;
  className?: string;
}) {
  const t = useTranslations("centres");
  const cadre = useRef<HTMLDivElement>(null);
  const [carte, setCarte] = useState<{
    L: typeof import("leaflet");
    vue: CarteLeaflet;
    reperes: LayerGroup;
  } | null>(null);
  const [echec, setEchec] = useState(false);
  const liste = Boolean(onSelection);

  useEffect(() => {
    let vue: CarteLeaflet | undefined;
    let annule = false;
    import("leaflet")
      .then((module) => {
        if (annule || !cadre.current) return;
        const L = module.default ?? module;
        // La molette défile la page : sur une fiche, la carte n'est qu'une étape.
        vue = L.map(cadre.current, { scrollWheelZoom: liste, minZoom: 5 });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(vue);
        vue.setView([12.65, -16.3], 9);
        setCarte({ L, vue, reperes: L.layerGroup().addTo(vue) });
      })
      .catch(() => {
        if (!annule) setEchec(true);
      });
    return () => {
      annule = true;
      vue?.remove();
      setCarte(null);
    };
  }, [liste]);

  // Cadrage : tous les points, ou le visiteur et les centres les plus proches.
  useEffect(() => {
    if (!carte || !points.length) return;
    const cibles = moi ? [moi, ...points.slice(0, 3)] : points;
    if (cibles.length === 1) {
      carte.vue.setView([cibles[0].latitude, cibles[0].longitude], 15);
      return;
    }
    carte.vue.fitBounds(
      cibles.map((c) => [c.latitude, c.longitude] as [number, number]),
      { padding: [40, 40], maxZoom: 15 },
    );
  }, [carte, points, moi]);

  useEffect(() => {
    if (!carte) return;
    const { L, vue, reperes } = carte;

    const dessiner = () => {
      reperes.clearLayers();
      for (const groupe of regrouper(points, vue)) {
        const [premier] = groupe;
        // Au zoom maximal, plus rien ne sépare deux centres au même endroit :
        // on les montre alors un par un.
        if (groupe.length > 1 && vue.getZoom() < 18) {
          const limites = L.latLngBounds(
            groupe.map((p) => [p.latitude, p.longitude] as [number, number]),
          );
          L.marker(limites.getCenter(), {
            title: t("regroupement", { n: groupe.length }),
            alt: t("regroupement", { n: groupe.length }),
            icon: L.divIcon({
              className: "",
              iconSize: [40, 40],
              html: `<span class="grid size-10 place-items-center rounded-full border-2 border-white bg-primary text-sm font-bold text-primary-foreground shadow-md">${groupe.length}</span>`,
            }),
          })
            .on("click", () =>
              vue.fitBounds(limites, { padding: [60, 60], maxZoom: 18 }),
            )
            .addTo(reperes);
          continue;
        }
        for (const point of groupe.length > 1 ? groupe : [premier]) {
          const actif = point.id === selection;
          const repere = L.marker([point.latitude, point.longitude], {
            title: point.nom,
            alt: point.nom,
            interactive: liste,
            keyboard: liste,
            zIndexOffset: actif ? 1000 : 0,
            icon: L.divIcon({
              className: "",
              iconSize: [32, 40],
              iconAnchor: [16, 39],
              html: `<span class="block ${actif ? "origin-bottom scale-125 text-[var(--c-rose)]" : "text-primary"} drop-shadow">${REPERE}</span>`,
            }),
          }).addTo(reperes);
          if (onSelection) repere.on("click", () => onSelection(point.id));
        }
      }
      if (moi) {
        L.marker([moi.latitude, moi.longitude], {
          title: t("vousEtesIci"),
          alt: t("vousEtesIci"),
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "",
            iconSize: [20, 20],
            html: '<span class="block size-5 rounded-full border-[3px] border-white bg-[var(--c-blue)] shadow-md"></span>',
          }),
        }).addTo(reperes);
      }
    };

    dessiner();
    vue.on("zoomend", dessiner);
    return () => {
      vue.off("zoomend", dessiner);
    };
  }, [carte, points, moi, selection, onSelection, liste, t]);

  return (
    // `isolate` : les calques de Leaflet montent jusqu'à z-index 1000 et
    // passeraient sinon par-dessus l'en-tête et les menus du site.
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-2xl border bg-muted",
        className,
      )}
    >
      <div ref={cadre} role="region" aria-label={t("carteTitre")} className="size-full" />
      {!carte ? (
        <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
          {echec ? (
            t("carteIndisponible")
          ) : (
            <span className="inline-flex items-center gap-2">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {t("chargementCarte")}
            </span>
          )}
        </p>
      ) : null}
    </div>
  );
}
