"use client";

import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { VignetteCatalogue, natureCatalogue } from "./vignette-catalogue";
import { fileUrl } from "@/lib/api/client";
import { centresApi, type CataloguePublic } from "@/lib/api/centres";
import { formatFileSize } from "@/lib/format";

/** Catalogues en ligne d'un centre. Chaque ouverture est comptée, sans nom. */
export function CataloguesCentre({ catalogues }: { catalogues: CataloguePublic[] }) {
  const t = useTranslations("centres");
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {catalogues.map((catalogue) => (
        <li key={catalogue.id}>
          <a
            href={fileUrl(catalogue.url)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              centresApi.ouvrirCatalogue(catalogue.id).catch(() => undefined);
            }}
            className="group flex h-full items-start gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40"
          >
            <VignetteCatalogue catalogue={catalogue} />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-semibold group-hover:text-primary">
                {catalogue.titre}
              </span>
              {catalogue.description ? (
                <span className="mt-1 line-clamp-3 text-sm text-muted-foreground">
                  {catalogue.description}
                </span>
              ) : null}
              <span className="mt-2 flex items-center gap-1 text-sm font-semibold text-primary">
                {t("ouvrirCatalogue")}
                <ArrowUpRight className="size-4" aria-hidden />
                <span className="font-normal text-muted-foreground">
                  {natureCatalogue(catalogue.type)}, {formatFileSize(catalogue.taille)}
                </span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
