import { FileText, FileType } from "lucide-react";
import { fileUrl } from "@/lib/api/client";
import type { CataloguePublic } from "@/lib/api/centres";

export function natureCatalogue(type: string): string {
  if (type === "application/pdf") return "PDF";
  return type.startsWith("image/") ? "Image" : "Word";
}

/** Aperçu d'une image, ou pictogramme du format. */
export function VignetteCatalogue({
  catalogue,
}: {
  catalogue: Pick<CataloguePublic, "type" | "url">;
}) {
  if (catalogue.type.startsWith("image/")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fileUrl(catalogue.url)}
        alt=""
        loading="lazy"
        className="h-20 w-16 shrink-0 rounded-lg border bg-muted object-cover"
      />
    );
  }
  const pdf = catalogue.type === "application/pdf";
  const Icone = pdf ? FileText : FileType;
  const teinte = pdf ? "var(--c-rose)" : "var(--c-blue)";
  return (
    <span
      className="grid h-20 w-16 shrink-0 place-items-center rounded-lg"
      style={{
        background: `color-mix(in oklch, ${teinte} 12%, transparent)`,
        color: teinte,
      }}
    >
      <Icone className="size-7" aria-hidden />
    </span>
  );
}
