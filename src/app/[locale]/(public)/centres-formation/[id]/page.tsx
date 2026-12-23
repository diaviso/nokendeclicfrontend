import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowLeft,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Phone,
  School,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { OffreCard } from "@/components/shared/offre-card";
import { EmptyState } from "@/components/shared/empty-state";
import { CarteDuCentre } from "@/components/centres/carte-du-centre";
import { CataloguesCentre } from "@/components/centres/catalogues-centre";
import { ContactCentre } from "@/components/centres/contact-centre";
import { SuiviConsultation } from "@/components/centres/suivi-consultation";
import { lienItineraire } from "@/lib/geographie";
import { fileUrl } from "@/lib/api/client";
import { offresServerApi } from "@/lib/api/offres";
import { centresServerApi, type CentreFormationDetail } from "@/lib/api/centres";
import type { Offre } from "@/lib/types";

export const revalidate = 300;

/** Rendue à la première visite, puis servie depuis le cache. */
export function generateStaticParams() {
  return [];
}

/** « Dossier, test, premier arrivé » : majuscule au premier, sigles intacts. */
function enumerer(valeurs: string[]) {
  return valeurs
    .map((valeur, i) =>
      i && /^\p{Lu}\p{Ll}/u.test(valeur)
        ? valeur[0].toLowerCase() + valeur.slice(1)
        : valeur,
    )
    .join(", ");
}

async function getCentre(id: string): Promise<CentreFormationDetail | null> {
  const numerique = Number(id);
  if (!Number.isInteger(numerique) || numerique < 1) return null;
  try {
    return await centresServerApi.fiche(numerique);
  } catch {
    return null;
  }
}

export async function generateMetadata(props: {
  params: Promise<{ id: string; locale: string }>;
}): Promise<Metadata> {
  const { id, locale } = await props.params;
  const centre = await getCentre(id);
  if (!centre) {
    const t = await getTranslations({ locale, namespace: "centres" });
    return { title: t("introuvable") };
  }
  const description = (centre.description ?? centre.domaines ?? centre.nom)
    .replace(/\s+/g, " ")
    .slice(0, 155);
  return {
    title: centre.nom,
    description,
    alternates: { canonical: `/centres-formation/${centre.id}` },
    openGraph: {
      title: centre.nom,
      description,
      images: centre.logoUrl ? [fileUrl(centre.logoUrl) ?? ""] : undefined,
    },
  };
}

export default async function CentreFormationPage(props: {
  params: Promise<{ id: string; locale: string }>;
}) {
  const { id, locale } = await props.params;
  setRequestLocale(locale);
  const t = await getTranslations("centres");

  const centre = await getCentre(id);
  if (!centre) notFound();

  // Les offres complètes, pour les afficher comme partout ailleurs.
  let formations: Offre[] = [];
  try {
    const page = await offresServerApi.list({ centreFormationId: centre.id, limit: 60 });
    formations = page.data;
  } catch {
    formations = [];
  }

  const lieu = [centre.adresse, centre.ville, centre.region].filter(
    (v, i, tous) => v && tous.indexOf(v) === i,
  );

  const { latitude, longitude } = centre;
  const position =
    latitude != null && longitude != null ? { latitude, longitude } : null;

  // Plusieurs présentations détaillent déjà les filières, plus finement que la
  // fiche : les reprendre au-dessus répéterait la même information.
  const filieresRedigees = /^\s*fili[èe]res\b/im.test(centre.description ?? "");

  // Seules les lignes renseignées paraissent : une fiche incomplète reste
  // propre, sans colonne de tirets.
  const enBref = (
    [
      [t("diplomes"), enumerer(centre.diplomes)],
      [t("duree"), centre.duree],
      [t("niveaux"), enumerer(centre.niveauxEntree)],
      [t("admission"), enumerer(centre.conditionsAdmission)],
      [
        t("sansDiplome"),
        centre.accepteSansDiplome == null
          ? null
          : t(centre.accepteSansDiplome ? "acceptes" : "nonAcceptes"),
      ],
      [t("regimes"), enumerer(centre.regimes)],
      [t("typesFormation"), enumerer(centre.typesFormation)],
      [t("statut"), centre.statut],
      [t("typeEtablissement"), centre.typeEtablissement],
      [t("departement"), centre.departement],
    ] as const
  ).filter(([, valeur]) => valeur);

  return (
    <div className="page-publique mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <SuiviConsultation centreId={centre.id} />
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 mb-4 rounded-lg"
        render={<Link href="/centres-formation" />}
      >
        <ArrowLeft className="size-4" />
        {t("retour")}
      </Button>

      <header className="overflow-hidden rounded-3xl border bg-card">
        <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/5 to-transparent sm:h-32" />
        <div className="-mt-12 flex flex-col gap-5 px-5 pb-6 sm:-mt-14 sm:flex-row sm:items-end sm:px-8">
          <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-3xl border-4 border-card bg-background shadow-sm sm:size-28">
            {centre.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={fileUrl(centre.logoUrl)}
                alt={centre.nom}
                className="size-full object-contain p-2"
              />
            ) : (
              <School className="size-10 text-muted-foreground" aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {centre.sigle ?? t("surtitre")}
            </p>
            <h1 className="text-balance text-2xl font-bold sm:text-3xl">{centre.nom}</h1>
            {lieu.length ? (
              <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" aria-hidden />
                {lieu.join(", ")}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {position ? (
              <Button
                variant="outline"
                className="rounded-xl"
                render={
                  <a
                    href={lienItineraire(position)}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <Navigation className="size-4" />
                {t("itineraire")}
              </Button>
            ) : null}
            {centre.telephone ? (
              <Button
                variant="outline"
                className="rounded-xl"
                render={<a href={`tel:${centre.telephone.replace(/\s+/g, "")}`} />}
              >
                <Phone className="size-4" />
                {t("appeler")}
              </Button>
            ) : null}
            {centre.emailContact ? (
              <Button
                variant="outline"
                className="rounded-xl"
                render={<a href={`mailto:${centre.emailContact}`} />}
              >
                <Mail className="size-4" />
                {t("ecrire")}
              </Button>
            ) : null}
            {centre.siteWeb ? (
              <Button
                variant="outline"
                className="rounded-xl"
                render={
                  <a href={centre.siteWeb} target="_blank" rel="noopener noreferrer nofollow" />
                }
              >
                <ExternalLink className="size-4" />
                {t("siteWeb")}
              </Button>
            ) : null}
          </div>
        </div>
        {centre.filieres.length || centre.domaines || centre.description || centre.telephone || centre.emailContact ? (
          <div className="grid gap-5 border-t px-5 py-5 sm:px-8 md:grid-cols-[1fr_16rem]">
            <div>
              {/* De même entre les filières et les domaines, qu'elles détaillent. */}
              {filieresRedigees ? null : centre.filieres.length ? (
                <div className="mb-4">
                  <h2 className="mb-2 text-sm font-semibold">{t("filieres")}</h2>
                  <ul className="flex flex-wrap gap-1.5">
                    {centre.filieres.map((filiere) => (
                      <li
                        key={filiere}
                        className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary"
                      >
                        {filiere}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : centre.domaines ? (
                <p className="mb-3 text-sm">
                  <span className="font-semibold">{t("domaines")} : </span>
                  {centre.domaines}
                </p>
              ) : null}
              {centre.description ? (
                <p className="whitespace-pre-line leading-relaxed text-muted-foreground">
                  {centre.description}
                </p>
              ) : null}
            </div>
            {centre.telephone || centre.emailContact ? (
              <div className="space-y-1 text-sm">
                <p className="font-semibold">{t("contact")}</p>
                {centre.telephone ? (
                  <p className="text-muted-foreground">{centre.telephone}</p>
                ) : null}
                {centre.emailContact ? (
                  <p className="break-all text-muted-foreground">{centre.emailContact}</p>
                ) : null}
                <ContactCentre centreId={centre.id} />
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      {enBref.length ? (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{t("enBref")}</h2>
          <dl className="grid gap-x-8 rounded-2xl border bg-card px-5 py-2 sm:grid-cols-2 sm:px-8">
            {enBref.map(([libelle, valeur]) => (
              <div key={libelle} className="border-b py-3 last:border-b-0">
                <dt className="text-sm text-muted-foreground">{libelle}</dt>
                <dd className="mt-0.5 font-medium">{valeur}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {centre.catalogues.length ? (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{t("sesCatalogues")}</h2>
          <CataloguesCentre catalogues={centre.catalogues} />
        </section>
      ) : null}

      {position ? (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{t("ouSituer")}</h2>
          <CarteDuCentre id={centre.id} nom={centre.nom} {...position} />
          {centre.positionApproximative ? (
            <p className="mt-2 text-sm text-muted-foreground">{t("approximative")}</p>
          ) : null}
        </section>
      ) : null}

      <section className="mt-10">
        <div className="mb-4">
          <h2 className="text-xl font-bold">{t("sesFormations")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("formations", { n: formations.length })}
          </p>
        </div>

        {formations.length === 0 ? (
          <EmptyState icon={School} title={t("aucuneFormation")} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {formations.map((offre) => (
              <OffreCard key={offre.id} offre={offre} href={`/offres/${offre.id}`} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
