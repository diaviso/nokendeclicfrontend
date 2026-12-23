"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";

const CarteCentres = dynamic(
  () => import("./carte-centres").then((m) => m.CarteCentres),
  { ssr: false, loading: () => <div className="h-72 rounded-2xl border bg-muted" /> },
);

/** Carte d'un seul centre, pour sa fiche. */
export function CarteDuCentre({
  id,
  nom,
  latitude,
  longitude,
}: {
  id: number;
  nom: string;
  latitude: number;
  longitude: number;
}) {
  const points = useMemo(
    () => [{ id, nom, latitude, longitude }],
    [id, nom, latitude, longitude],
  );
  return <CarteCentres points={points} className="h-72" />;
}
