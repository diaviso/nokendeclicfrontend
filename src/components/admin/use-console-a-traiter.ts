"use client";

import { useQuery } from "@tanstack/react-query";
import { adminApi, centresApi, offresApi } from "@/lib/api";

export const CLE_CATALOGUES = ["admin", "catalogues"] as const;

/**
 * Ce qui attend une décision dans la console : offres et catalogues déposés à
 * valider, signalements encore ouverts.
 *
 * Les clés de requête sont celles des pages Validation et Signalements : la
 * pastille du menu et la liste partagent le même cache, et une décision prise
 * sur la page met le compteur à jour sans nouvel appel.
 */
export function useConsoleATraiter(actif = true) {
  const validation = useQuery({
    queryKey: ["admin", "moderation"],
    queryFn: offresApi.enAttente,
    enabled: actif,
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const signalements = useQuery({
    queryKey: ["admin", "feedback"],
    queryFn: adminApi.feedbacks,
    enabled: actif,
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const catalogues = useQuery({
    queryKey: CLE_CATALOGUES,
    queryFn: centresApi.catalogues,
    enabled: actif,
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const cataloguesEnAttente = (catalogues.data ?? []).filter(
    (catalogue) => catalogue.statut === "EN_ATTENTE",
  );
  const offresEnAttente = validation.data ?? [];
  const signalementsOuverts = (signalements.data ?? []).filter(
    (feedback) => feedback.statut === "OUVERT",
  );

  return {
    offresEnAttente,
    signalementsOuverts,
    cataloguesEnAttente,
    compteurs: {
      validation: offresEnAttente.length,
      signalements: signalementsOuverts.length,
      catalogues: cataloguesEnAttente.length,
    },
    total:
      offresEnAttente.length +
      signalementsOuverts.length +
      cataloguesEnAttente.length,
    chargement: validation.isLoading || signalements.isLoading,
  };
}
