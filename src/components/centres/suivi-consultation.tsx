"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { centresApi } from "@/lib/api/centres";

const CLE_VISITEUR = "noken.visiteur";
const DELAI = 30 * 60_000;

/**
 * Derniers envois de cette page. La fiche est remontée quand la session est
 * reconnue (elle passe dans la coquille de l'espace) : sans ce garde-fou, deux
 * envois simultanés partiraient et seraient comptés deux fois.
 */
const envois = new Map<number, number>();

/** Identifiant aléatoire de ce navigateur, sans lien avec une identité. */
function visiteur(): string | undefined {
  try {
    const connu = window.localStorage.getItem(CLE_VISITEUR);
    if (connu) return connu;
    const nouveau = crypto.randomUUID();
    window.localStorage.setItem(CLE_VISITEUR, nouveau);
    return nouveau;
  } catch {
    // Stockage refusé : la consultation n'est simplement pas comptée.
    return undefined;
  }
}

/**
 * Compte la consultation d'une fiche. Depuis le navigateur, car la page est
 * servie depuis un cache : le serveur ne voit pas passer chaque lecture.
 */
export function SuiviConsultation({ centreId }: { centreId: number }) {
  const { user, isLoading } = useAuth();
  const connecte = Boolean(user);

  useEffect(() => {
    if (isLoading) return;
    if (Date.now() - (envois.get(centreId) ?? 0) < DELAI) return;
    envois.set(centreId, Date.now());
    centresApi
      .consulter(centreId, connecte ? undefined : visiteur())
      .catch(() => envois.delete(centreId));
  }, [centreId, isLoading, connecte]);

  return null;
}
