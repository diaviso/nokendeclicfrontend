"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useAuth } from "@/hooks/use-auth";
import { centresApi } from "@/lib/api/centres";

/**
 * Personne à contacter, pour un membre connecté. Le nom d'une personne n'a pas
 * à être indexé par les moteurs de recherche : il n'est pas dans la page.
 */
export function ContactCentre({ centreId }: { centreId: number }) {
  const t = useTranslations("centres");
  const { user } = useAuth();
  const { data: contact } = useQuery({
    queryKey: ["centres-formation", centreId, "contact"],
    queryFn: () => centresApi.contact(centreId),
    enabled: Boolean(user),
    staleTime: 10 * 60_000,
  });
  if (!contact) return null;
  return (
    <div className="pt-2">
      <p className="font-semibold">{t("personneAContacter")}</p>
      <p className="text-muted-foreground">
        {contact.nom}
        {contact.fonction ? `, ${contact.fonction.toLowerCase()}` : null}
      </p>
    </div>
  );
}
