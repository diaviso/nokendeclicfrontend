"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Check,
  ClipboardList,
  Eye,
  Globe,
  GraduationCap,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  School,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TagInput } from "@/components/shared/tag-input";
import { ChoixMultiples } from "@/components/admin/choix-multiples";
import {
  ConsoleChamp,
  ConsoleChoixImage,
  ConsoleDialogue,
  ConsoleInterrupteur,
  ConsoleSection,
} from "@/components/admin/console-kit";
import {
  centresApi,
  errorMessage,
  fileUrl,
  type CentreFormationPayload,
  type CentrePourAdministration,
} from "@/lib/api";
import type { Position } from "@/lib/geographie";

const TEINTE = "var(--c-teal)";
export const CLE_CENTRES = ["admin", "centres"] as const;

/** Réponses proposées par la fiche d'identification F01. */
const MILIEUX = ["Urbain", "Périurbain", "Rural"];
const STATUTS = ["Public", "Privé laïc", "Privé confessionnel"];
const TYPES_ETABLISSEMENT = [
  "Centre de formation professionnelle",
  "Centre de formation par apprentissage",
  "Centre de formation de maîtres (ETFP)",
  "ISEP",
];
const LISTES = {
  diplomes: ["CAP", "BEP", "BT", "BTS", "CPS", "CQP/Attestation"],
  typesFormation: [
    "Formation initiale",
    "Formation continue (travailleurs en poste)",
    "Qualifiante courte (< 6 mois)",
    "Apprentissage en atelier",
    "Formation à distance",
  ],
  regimes: ["Cours du jour", "Cours du soir", "Week-end", "Modulaire"],
  conditionsAdmission: [
    "Concours",
    "Dossier",
    "Test",
    "Orientation par l'État",
    "Premier arrivé",
  ],
  niveauxEntree: ["Aucun", "CFEE", "BFEM", "Baccalauréat"],
} as const;

const TEXTES = [
  "nom",
  "sigle",
  "code",
  "description",
  "domaines",
  "adresse",
  "ville",
  "departement",
  "region",
  "milieu",
  "statut",
  "typeEtablissement",
  "duree",
  "telephone",
  "emailContact",
  "siteWeb",
  "contactNom",
  "contactFonction",
] as const;
type Texte = (typeof TEXTES)[number];

interface Valeurs {
  textes: Record<Texte, string>;
  filieres: string[];
  listes: Record<keyof typeof LISTES, string[]>;
  gps: string;
  sansDiplome: "" | "oui" | "non";
  positionApproximative: boolean;
  contactAccepte: boolean;
  estPublie: boolean;
}

function valeursInitiales(centre: CentrePourAdministration | null): Valeurs {
  return {
    textes: Object.fromEntries(
      TEXTES.map((cle) => [cle, centre?.[cle] ?? ""]),
    ) as Valeurs["textes"],
    filieres: centre?.filieres ?? [],
    listes: Object.fromEntries(
      Object.keys(LISTES).map((cle) => [
        cle,
        centre?.[cle as keyof typeof LISTES] ?? [],
      ]),
    ) as Valeurs["listes"],
    gps:
      centre?.latitude != null && centre.longitude != null
        ? `${centre.latitude}, ${centre.longitude}`
        : "",
    sansDiplome:
      centre?.accepteSansDiplome == null
        ? ""
        : centre.accepteSansDiplome
          ? "oui"
          : "non",
    positionApproximative: centre?.positionApproximative ?? false,
    contactAccepte: centre?.contactAccepte ?? false,
    // Masqué d'abord : une fiche neuve est rarement complète du premier coup.
    estPublie: centre?.estPublie ?? false,
  };
}

/** « 12.57788, -16.27352 », tel que Google Maps le copie. `null` si illisible. */
function lirePosition(saisie: string): Position | null {
  const trouve = saisie
    .trim()
    .match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,2}(?:\.\d+)?)$/);
  return trouve
    ? { latitude: Number(trouve[1]), longitude: Number(trouve[2]) }
    : null;
}

export function DialogueCentre({
  centre,
  onFermer,
}: {
  centre: CentrePourAdministration | null;
  onFermer: () => void;
}) {
  const queryClient = useQueryClient();
  const [v, setV] = useState<Valeurs>(() => valeursInitiales(centre));
  const [logo, setLogo] = useState<File | null>(null);
  const modifier = (suite: Partial<Valeurs>) => setV((avant) => ({ ...avant, ...suite }));
  const ecrire = (cle: Texte, valeur: string) =>
    setV((avant) => ({ ...avant, textes: { ...avant.textes, [cle]: valeur } }));

  const position = v.gps.trim() ? lirePosition(v.gps) : null;
  const gpsIllisible = Boolean(v.gps.trim() && !position);

  const enregistrer = useMutation({
    mutationFn: async () => {
      // Un champ vidé part en `null` : c'est ce qui l'efface côté serveur.
      const textes = Object.fromEntries(
        TEXTES.map((cle) => [cle, v.textes[cle].trim() || null]),
      );
      const payload: CentreFormationPayload = {
        ...textes,
        nom: v.textes.nom.trim(),
        filieres: v.filieres,
        ...v.listes,
        latitude: position?.latitude ?? null,
        longitude: position?.longitude ?? null,
        positionApproximative: Boolean(position) && v.positionApproximative,
        accepteSansDiplome: v.sansDiplome ? v.sansDiplome === "oui" : null,
        contactAccepte: v.contactAccepte,
        estPublie: v.estPublie,
      };
      const enregistre = centre
        ? await centresApi.modifier(centre.id, payload)
        : await centresApi.creer(payload);
      if (logo) await centresApi.logo(enregistre.id, logo);
      return enregistre;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CLE_CENTRES });
      toast.success(centre ? "Centre mis à jour" : "Centre créé");
      onFermer();
    },
    onError: (error) =>
      toast.error("Enregistrement impossible", { description: errorMessage(error) }),
  });

  const champ = (
    cle: Texte,
    libelle: string,
    props: React.ComponentProps<typeof Input> & {
      large?: boolean;
      aide?: string;
      obligatoire?: boolean;
    } = {},
  ) => {
    const { large, aide, obligatoire, ...reste } = props;
    return (
      <ConsoleChamp
        id={`centre-${cle}`}
        libelle={libelle}
        requis={obligatoire}
        large={large}
        aide={aide}
      >
        <Input
          id={`centre-${cle}`}
          value={v.textes[cle]}
          onChange={(e) => ecrire(cle, e.target.value)}
          {...reste}
        />
      </ConsoleChamp>
    );
  };

  const choix = (cle: Texte, libelle: string, options: string[]) => (
    <ConsoleChamp id={`centre-${cle}`} libelle={libelle} requis>
      <select
        id={`centre-${cle}`}
        value={v.textes[cle]}
        onChange={(e) => ecrire(cle, e.target.value)}
        className="h-9 w-full rounded-md border bg-transparent px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <option value="">À renseigner</option>
        {[...new Set([...options, v.textes[cle]])].filter(Boolean).map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </ConsoleChamp>
  );

  const liste = (cle: keyof typeof LISTES, libelle: string) => (
    <ConsoleChamp libelle={libelle} requis large>
      <ChoixMultiples
        libelle={libelle}
        options={LISTES[cle]}
        valeur={v.listes[cle]}
        onChange={(valeur) => modifier({ listes: { ...v.listes, [cle]: valeur } })}
      />
    </ConsoleChamp>
  );

  const valide = v.textes.nom.trim().length >= 2 && !gpsIllisible;

  return (
    <ConsoleDialogue
      onFermer={onFermer}
      icone={centre ? Pencil : Plus}
      teinte={TEINTE}
      taille="xl"
      titre={centre ? `Modifier ${centre.nom}` : "Nouveau centre de formation"}
      description="Les champs marqués d'une étoile sont ceux de la fiche d'identification : ils sont exigés pour mettre un nouveau centre en ligne. Vous pouvez enregistrer la fiche masquée et la compléter plus tard."
      onSubmit={() => valide && !enregistrer.isPending && enregistrer.mutate()}
      pied={
        <>
          <Button type="button" variant="ghost" className="rounded-lg" onClick={onFermer}>
            Annuler
          </Button>
          <Button type="submit" className="rounded-lg" disabled={enregistrer.isPending || !valide}>
            {enregistrer.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {centre ? "Enregistrer" : "Créer le centre"}
          </Button>
        </>
      }
    >
      <ConsoleSection titre="Identité" icone={School}>
        <ConsoleChoixImage
          libelle="Logo du centre"
          aide="PNG, JPG ou WebP, fond clair de préférence"
          actuelle={centre?.logoUrl ? fileUrl(centre.logoUrl) : null}
          fichier={logo}
          onChange={setLogo}
          icone={School}
        />
        {champ("nom", "Dénomination", { obligatoire: true, maxLength: 160, large: true })}
        {champ("sigle", "Sigle", { maxLength: 60 })}
        {champ("code", "Code de la fiche", { maxLength: 30, placeholder: "ZG-ZIG-05" })}
        {choix("statut", "Statut", STATUTS)}
        {choix("typeEtablissement", "Type d'établissement", TYPES_ETABLISSEMENT)}
        <ConsoleChamp
          id="centre-description"
          libelle="Présentation"
          large
          aide="Diplômes, durée et admission ont leur propre champ plus bas : inutile de les répéter ici."
        >
          <Textarea
            id="centre-description"
            rows={5}
            value={v.textes.description}
            onChange={(e) => ecrire("description", e.target.value)}
            maxLength={2000}
            placeholder="Histoire du centre, équipements, débouchés…"
          />
        </ConsoleChamp>
      </ConsoleSection>

      <ConsoleSection titre="Localisation" icone={MapPin}>
        {champ("adresse", "Quartier ou village", { obligatoire: true })}
        {champ("ville", "Commune", { obligatoire: true })}
        {champ("departement", "Département", { obligatoire: true })}
        {champ("region", "Région")}
        {choix("milieu", "Milieu", MILIEUX)}
        <ConsoleChamp
          id="centre-gps"
          libelle="Position GPS"
          requis
          erreur={
            gpsIllisible ? "Attendu : latitude, longitude. Ex. 12.57788, -16.27352" : undefined
          }
          aide="Dans Google Maps, appui long sur le lieu, puis copiez les deux nombres."
        >
          <Input
            id="centre-gps"
            value={v.gps}
            onChange={(e) => modifier({ gps: e.target.value })}
            placeholder="12.57788, -16.27352"
          />
        </ConsoleChamp>
        <ConsoleInterrupteur
          icone={MapPin}
          libelle="Position approximative"
          description="Prévient le jeune que le lieu exact peut différer de quelques centaines de mètres."
          coche={v.positionApproximative}
          onChange={(positionApproximative) => modifier({ positionApproximative })}
        />
      </ConsoleSection>

      <ConsoleSection titre="Formations" icone={GraduationCap}>
        {champ("domaines", "Spécialité", {
          obligatoire: true,
          maxLength: 300,
          large: true,
          aide: "En une phrase : elle paraît sur la carte du centre et sert à la recherche.",
        })}
        <ConsoleChamp id="centre-filieres" libelle="Filières" requis large>
          <TagInput
            id="centre-filieres"
            value={v.filieres}
            onChange={(filieres) => modifier({ filieres })}
            placeholder="Couture, électricité, cuisine…"
            max={40}
          />
        </ConsoleChamp>
        {liste("diplomes", "Diplômes préparés")}
        {champ("duree", "Durée", { obligatoire: true, placeholder: "36 mois" })}
        <ConsoleChamp id="centre-sans-diplome" libelle="Jeunes sans diplôme acceptés" requis>
          <select
            id="centre-sans-diplome"
            value={v.sansDiplome}
            onChange={(e) =>
              modifier({ sansDiplome: e.target.value as Valeurs["sansDiplome"] })
            }
            className="h-9 w-full rounded-md border bg-transparent px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <option value="">À renseigner</option>
            <option value="oui">Oui</option>
            <option value="non">Non</option>
          </select>
        </ConsoleChamp>
        {liste("typesFormation", "Types de formation")}
        {liste("regimes", "Régime")}
        {liste("conditionsAdmission", "Conditions d'admission")}
        {liste("niveauxEntree", "Niveau d'entrée")}
      </ConsoleSection>

      <ConsoleSection
        titre="Contact public"
        description="Publié sur la fiche : un jeune doit pouvoir joindre le centre."
        icone={Phone}
      >
        {champ("telephone", "Téléphone", { obligatoire: true, placeholder: "+221 …" })}
        {champ("emailContact", "Courriel", { type: "email" })}
        {champ("siteWeb", "Site web", { type: "url", placeholder: "https://", large: true })}
      </ConsoleSection>

      <ConsoleSection
        titre="Personne à contacter"
        description="Le nom n'est montré qu'aux membres connectés, et seulement si la personne l'accepte."
        icone={UserRound}
      >
        {champ("contactNom", "Prénom et nom", { obligatoire: true })}
        {champ("contactFonction", "Fonction", { obligatoire: true })}
        <ConsoleInterrupteur
          icone={ClipboardList}
          libelle="Accepte d'être recontactée"
          coche={v.contactAccepte}
          onChange={(contactAccepte) => modifier({ contactAccepte })}
        />
      </ConsoleSection>

      <ConsoleSection titre="Diffusion" icone={Globe} colonnes={1}>
        <ConsoleInterrupteur
          icone={Eye}
          libelle="Visible du public"
          description="Masqué, le centre reste éditable ici mais n'apparaît plus sur le site."
          coche={v.estPublie}
          onChange={(estPublie) => modifier({ estPublie })}
        />
      </ConsoleSection>
    </ConsoleDialogue>
  );
}
