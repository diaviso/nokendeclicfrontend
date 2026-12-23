import type { StatutModeration } from "@/lib/types";
import { api, serverFetch } from "./client";

/** Fiche d'identification d'un centre (F01), partie publique. */
export interface FicheCentre {
  sigle?: string | null;
  departement?: string | null;
  milieu?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  /** Position relevée avec une faible précision : le lieu exact peut différer. */
  positionApproximative: boolean;
  statut?: string | null;
  typeEtablissement?: string | null;
  filieres: string[];
  diplomes: string[];
  duree?: string | null;
  typesFormation: string[];
  regimes: string[];
  conditionsAdmission: string[];
  niveauxEntree: string[];
  accepteSansDiplome?: boolean | null;
}

/** Catalogue ou brochure, tel que le public le voit. */
export interface CataloguePublic {
  id: number;
  titre: string;
  description?: string | null;
  url: string;
  nomFichier: string;
  /** Type MIME du fichier. */
  type: string;
  taille: number;
  dateModeration?: string | null;
}

/** Catalogue vu par son centre et par l'administration. */
export interface Catalogue extends CataloguePublic {
  centreId: number;
  statut: StatutModeration;
  motifRefus?: string | null;
  ouvertures: number;
  createdAt: string;
  updatedAt: string;
}

interface Personne {
  id: number;
  username: string;
  firstName?: string | null;
  lastName?: string | null;
}

export interface CatalogueAModerer extends Catalogue {
  centre: { id: number; nom: string; logoUrl?: string | null; estPublie: boolean };
  deposePar?: Personne | null;
}

/** Ce qu'il reste à renseigner sur une fiche. */
export interface Completude {
  manquants: string[];
  totalObligatoires: number;
}

export interface MoisDeConsultation {
  /** « AAAA-MM ». */
  mois: string;
  consultations: number;
  uniques: number;
}

/** Visibilité d'un centre : des nombres, jamais de noms. */
export interface StatistiquesCentre {
  total: number;
  uniques: number;
  membres: number;
  moisEnCours: number;
  uniquesMois: number;
  moisPrecedent: number;
  derniere?: string | null;
  parMois: MoisDeConsultation[];
  catalogues: { publies: number; ouvertures: number };
  /** Première consultation mesurée, tous centres confondus. */
  suiviDepuis?: string | null;
}

export interface VisibiliteCentre {
  id: number;
  nom: string;
  ville?: string | null;
  departement?: string | null;
  estPublie: boolean;
  consultations: number;
  uniques: number;
  derniere?: string | null;
  catalogues: number;
  ouvertures: number;
}

export interface VisibiliteDesCentres {
  centres: VisibiliteCentre[];
  bilan: { consultations: number; uniques: number; suiviDepuis?: string | null };
  parMois: MoisDeConsultation[];
}

/** Centre de formation, tel que le public le voit. */
export interface CentreFormation extends FicheCentre {
  id: number;
  nom: string;
  logoUrl?: string | null;
  description?: string | null;
  /** Domaines enseignés, en texte libre. */
  domaines?: string | null;
  adresse?: string | null;
  ville?: string | null;
  region?: string | null;
  telephone?: string | null;
  emailContact?: string | null;
  siteWeb?: string | null;
  estPublie: boolean;
  /** Nombre de formations publiées (liste publique). */
  _count?: { formations: number; catalogues: number };
}

/** Formation dispensée par un centre, résumée pour sa fiche. */
export interface FormationDuCentre {
  id: number;
  titre: string;
  slug?: string | null;
  imageUrl?: string | null;
  localisation?: string | null;
  entreprise?: string | null;
  dateLimite?: string | null;
  datePublication: string;
}

export interface CentreFormationDetail extends CentreFormation {
  formations: FormationDuCentre[];
  catalogues: CataloguePublic[];
}

/** Centre vu par le compte partenaire qui le gère. */
export interface MonCentre extends CentreFormation, ContactInterne, Completude {
  catalogues: Catalogue[];
}

/** Réservé à l'administration et au centre. */
interface ContactInterne {
  code?: string | null;
  contactNom?: string | null;
  contactFonction?: string | null;
  /** La personne accepte d'être contactée : son nom est montré aux membres. */
  contactAccepte: boolean;
}

/** Centre vu par l'administration : avec toutes ses formations reliées. */
export interface CentrePourAdministration
  extends Omit<CentreFormation, "_count">, ContactInterne, Completude {
  formations: { id: number; titre: string }[];
  gestionnaires: (Personne & { email: string; role: string })[];
  _count: { catalogues: number; consultations: number };
}

/** `null` efface la valeur enregistrée ; un champ absent n'est pas touché. */
export type CentreFormationPayload = Pick<CentreFormation, "nom"> &
  Partial<
    Omit<CentreFormation, "id" | "nom" | "logoUrl" | "_count"> & ContactInterne
  >;

export interface CentresFiltre {
  region?: string;
  search?: string;
}

export interface EnvoiCatalogue {
  titre: string;
  description?: string;
  fichier?: File | null;
}

/** 15 Mo sur un réseau mobile dépassent largement le délai habituel. */
const ENVOI_FICHIER = {
  headers: { "Content-Type": "multipart/form-data" },
  timeout: 5 * 60_000,
};

function formulaireCatalogue({ titre, description, fichier }: EnvoiCatalogue) {
  const form = new FormData();
  form.append("titre", titre);
  if (description) form.append("description", description);
  if (fichier) form.append("file", fichier);
  return form;
}

export const centresApi = {
  async lister(filtre: CentresFiltre = {}): Promise<CentreFormation[]> {
    const { data } = await api.get<CentreFormation[]>("/api/centres-formation", {
      params: {
        region: filtre.region || undefined,
        search: filtre.search || undefined,
      },
    });
    return data;
  },

  async fiche(id: number): Promise<CentreFormationDetail> {
    const { data } = await api.get<CentreFormationDetail>(
      `/api/centres-formation/${id}`,
    );
    return data;
  },

  /** Compte la consultation d'une fiche ; le serveur écarte les répétitions. */
  async consulter(id: number, visiteur?: string) {
    await api.post(`/api/centres-formation/${id}/consultation`, { visiteur });
  },

  async ouvrirCatalogue(id: number) {
    await api.post(`/api/centres-formation/catalogues/${id}/ouverture`);
  },

  /** Personne à contacter ; réservé aux membres connectés. */
  async contact(id: number) {
    const { data } = await api.get<{
      contact: { nom: string; fonction?: string | null } | null;
    }>(`/api/centres-formation/${id}/contact`);
    return data.contact;
  },

  /* ---------------------------------------------------- Espace du centre */

  /** Centre géré par le compte connecté, ou `null`. */
  async monCentre(): Promise<MonCentre | null> {
    const { data } = await api.get<{ centre: MonCentre | null }>(
      "/api/centres-formation/mon-centre",
    );
    return data.centre;
  },

  async mesStatistiques(): Promise<StatistiquesCentre> {
    const { data } = await api.get<StatistiquesCentre>(
      "/api/centres-formation/mon-centre/statistiques",
    );
    return data;
  },

  /** `id` fourni : corrige ce catalogue, qui repasse en validation. */
  async deposerCatalogue(envoi: EnvoiCatalogue, id?: number) {
    const base = "/api/centres-formation/mon-centre/catalogues";
    const { data } = await api.request<Catalogue>({
      method: id ? "PUT" : "POST",
      url: id ? `${base}/${id}` : base,
      data: formulaireCatalogue(envoi),
      ...ENVOI_FICHIER,
    });
    return data;
  },

  async retirerCatalogue(id: number) {
    await api.delete(`/api/centres-formation/mon-centre/catalogues/${id}`);
  },

  /* ------------------------------------------------------ Administration */

  async catalogues(): Promise<CatalogueAModerer[]> {
    const { data } = await api.get<CatalogueAModerer[]>(
      "/api/centres-formation/administration/catalogues",
    );
    return data;
  },

  /** Dépôt par l'administration : en ligne aussitôt. */
  async publierCatalogue(centreId: number, envoi: EnvoiCatalogue) {
    const { data } = await api.post<Catalogue>(
      `/api/centres-formation/administration/${centreId}/catalogues`,
      formulaireCatalogue(envoi),
      ENVOI_FICHIER,
    );
    return data;
  },

  async modererCatalogue(
    id: number,
    decision: { statut: "PUBLIEE" | "REFUSEE"; motif?: string },
  ) {
    const { data } = await api.patch<CatalogueAModerer>(
      `/api/centres-formation/administration/catalogues/${id}/moderation`,
      decision,
    );
    return data;
  },

  async supprimerCatalogue(id: number) {
    await api.delete(`/api/centres-formation/administration/catalogues/${id}`);
  },

  async definirGestionnaires(id: number, userIds: number[]) {
    const { data } = await api.put<CentrePourAdministration>(
      `/api/centres-formation/administration/${id}/gestionnaires`,
      { userIds },
    );
    return data;
  },

  /** @param jours taille de la période ; 0 pour tout l'historique. */
  async visibilite(jours: number): Promise<VisibiliteDesCentres> {
    const { data } = await api.get<VisibiliteDesCentres>(
      "/api/centres-formation/administration/statistiques",
      { params: { jours } },
    );
    return data;
  },

  async statistiques(id: number): Promise<StatistiquesCentre> {
    const { data } = await api.get<StatistiquesCentre>(
      `/api/centres-formation/administration/${id}/statistiques`,
    );
    return data;
  },

  async listerPourAdministration(): Promise<CentrePourAdministration[]> {
    const { data } = await api.get<CentrePourAdministration[]>(
      "/api/centres-formation/administration",
    );
    return data;
  },

  async creer(payload: CentreFormationPayload) {
    const { data } = await api.post<CentrePourAdministration>(
      "/api/centres-formation/administration",
      payload,
    );
    return data;
  },

  async modifier(id: number, payload: CentreFormationPayload) {
    const { data } = await api.put<CentrePourAdministration>(
      `/api/centres-formation/administration/${id}`,
      payload,
    );
    return data;
  },

  async supprimer(id: number) {
    const { data } = await api.delete<{ ok: boolean }>(
      `/api/centres-formation/administration/${id}`,
    );
    return data;
  },

  async logo(id: number, fichier: File) {
    const form = new FormData();
    form.append("file", fichier);
    const { data } = await api.post<CentrePourAdministration>(
      `/api/centres-formation/administration/${id}/logo`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },

  async definirFormations(id: number, offreIds: number[]) {
    const { data } = await api.put<CentrePourAdministration>(
      `/api/centres-formation/administration/${id}/formations`,
      { offreIds },
    );
    return data;
  },
};

const LISTES_VIDES = {
  filieres: [],
  diplomes: [],
  typesFormation: [],
  regimes: [],
  conditionsAdmission: [],
  niveauxEntree: [],
  catalogues: [],
};

/** Variante serveur, pour les pages publiques indexables. */
export const centresServerApi = {
  lister(filtre: CentresFiltre = {}) {
    const params = new URLSearchParams();
    if (filtre.region) params.set("region", filtre.region);
    if (filtre.search) params.set("search", filtre.search);
    const requete = params.size ? `?${params}` : "";
    return serverFetch<CentreFormation[]>(`/api/centres-formation${requete}`, {
      revalidate: 300,
      tags: ["centres"],
    });
  },

  async fiche(id: number): Promise<CentreFormationDetail> {
    const centre = await serverFetch<CentreFormationDetail>(
      `/api/centres-formation/${id}`,
      { revalidate: 300, tags: ["centres"] },
    );
    // Le cache survit aux mises en ligne : une réponse gardée d'avant l'ajout
    // de ces listes ne les contient pas.
    return { ...LISTES_VIDES, ...centre };
  },
};
