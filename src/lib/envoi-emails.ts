/**
 * Envoi d'e-mails en masse (annonces et invitations d'import).
 *
 * Il reste fermé tant qu'aucun abonnement d'envoi n'est configuré : la boîte
 * actuelle a une petite limite quotidienne, partagée avec les codes de
 * vérification et les mots de passe oubliés. Passer à `true` une fois
 * l'abonnement en place.
 */
export const EMAILS_EN_MASSE_ACTIFS: boolean = false;

export const MESSAGE_EMAILS_EN_MASSE =
  "Aucun abonnement pour l'envoi d'e-mails en masse n'a encore été configuré.";
