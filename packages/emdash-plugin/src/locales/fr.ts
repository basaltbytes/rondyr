import type { Strings } from "./en.ts";

export const fr: Strings = {
  messages: {
    title: "Messages",
    folders: { accepted: "Boîte de réception", quarantined: "À examiner", archived: "Archivés" },
    allForms: "Tous les formulaires",
    formFilter: "Formulaire",
    empty: "Aucun message dans ce dossier.",
    loadMore: "Afficher plus",
    loading: "Chargement…",
    back: "Retour à la liste",
    received: "Reçu le {date}",
    reasonLabel: "Pourquoi il faut l’examiner",
    accept: "Accepter",
    archive: "Archiver",
    working: "Enregistrement…",
    alreadyDecided: "Quelqu’un a déjà tranché ce message. La liste est de nouveau à jour.",
    noFields: "Ce message n’a aucun champ.",
  },
  status: {
    received: "Reçu",
    classifying: "En cours d’analyse",
    accepted: "Accepté",
    quarantined: "À examiner",
    archived: "Archivé",
  },
  reasons: {
    "probable-spam": "Indésirable probable",
    ambiguous: "Classement incertain",
    "low-relevance": "Peu lié à votre activité",
    solicitation: "Démarchage commercial non sollicité",
    "classification-error": "Analyse indisponible",
    honeypot: "Champ piège rempli",
    repetition: "Envois répétés",
    "turnstile-failed": "Échec de la vérification Turnstile",
    "blocked-term": "Mot ou expression bloqué",
    quota: "Plafond quotidien de classification atteint",
    unknown: "Mis de côté pour examen",
  },
  errors: {
    unreachable:
      "Rondyr ne répond pas pour le moment. Rien n’est affiché tant qu’il ne répond pas.",
    unauthorized:
      "Rondyr refuse le jeton d’API. Créez un jeton dans Rondyr, enregistrez-le dans RONDYR_API_TOKEN, puis redéployez le site.",
    "not-found": "Rondyr ne connaît pas ce message, ou il appartient à une autre organisation.",
    conflict: "Quelqu’un a déjà tranché ce message.",
    unexpected: "Rondyr a envoyé une réponse que ce plugin ne comprend pas.",
    "token-missing":
      "RONDYR_API_TOKEN n’est pas défini. Les soumissions attendent dans la file, et cette page ne peut pas lire Rondyr.",
    "token-malformed":
      "RONDYR_API_TOKEN n’est pas un jeton d’API Rondyr, qui commence par rdr_ et compte 47 caractères. Les soumissions attendent dans la file jusqu’à ce qu’il soit de nouveau défini avec le jeton affiché par Rondyr.",
    failed: "La requête a échoué. Réessayez dans un instant.",
  },
  setup: {
    webhookSecretMissing:
      "RONDYR_WEBHOOK_SECRET n’est pas défini. Le site refuse le webhook de Rondyr : les messages acceptés n’envoient aucun e-mail.",
  },
  queue: {
    summary:
      "En attente d’envoi à Rondyr : {pending}. En échec : {failed}. Sans formulaire Rondyr : {unlinked}.",
    retry: "Réessayer les soumissions en échec",
    retrying: "Nouvel essai…",
    statusUnavailable: "La file des soumissions pour Rondyr est illisible.",
    unqueued:
      "{count} soumissions acceptées depuis le {date} n’ont pas pu entrer dans la file pour Rondyr : Rondyr ne les a pas. Le plugin Forms les a gardées : un administrateur peut les télécharger dans les réglages Rondyr.",
  },
  widget: {
    toReview: "Messages à examiner",
    open: "Ouvrir les messages",
  },
  settings: {
    title: "Rondyr",
    adminOnly: "Seuls les administrateurs peuvent modifier ces réglages.",
    noForms: "Aucun formulaire pour le moment. Créez-en un dans Formulaires.",
    noDeclaredForms: "Déclarez d’abord un formulaire dans astro.config.mjs.",
    rondyrForm: "Formulaire Rondyr",
    rondyrFormHelp:
      "Plusieurs formulaires peuvent partager un formulaire Rondyr, comme les versions d’un même formulaire dans plusieurs langues. Un message part vers les destinataires du formulaire depuis lequel il a été envoyé.",
    notLinked: "Non relié",
    recipients: "Destinataires des notifications",
    recipientsHelp:
      "Une adresse par ligne. Chacune reçoit un e-mail quand Rondyr accepte un message de ce formulaire.",
    save: "Enregistrer",
    saved: "Enregistré.",
    invalidEmail: "{email} n’est pas une adresse e-mail valide.",
    tooManyRecipients: "Un formulaire a au plus {max} destinataires.",
    webhookUrl: "URL du webhook à ajouter comme destination de chaque formulaire Rondyr relié",
    unavailable: "La liste des formulaires Rondyr est illisible :",
    formsEmailsHeld:
      "Le plugin Forms n’envoie ni sa propre notification ni son résumé quotidien pour ce formulaire : les destinataires ci-dessous reçoivent chaque message une fois que Rondyr l’accepte. Un envoi qui ne passe pas par /api/form reçoit toujours les e-mails du plugin Forms.",
    autoReplyHeld:
      "La réponse automatique réglée dans Forms part vers le visiteur quand Rondyr accepte le message, pas avant. Un message en quarantaine ne la reçoit que si quelqu’un l’accepte.",
    formsEmailsNotHeld:
      "Le plugin Forms a envoyé par e-mail le dernier message de ce formulaire dès son arrivée, avant que Rondyr le classe, parce que le site charge formsPlugin(). Dans astro.config.mjs, remplacez-le par formsWithoutSubmissions() ou formsWithRondyr() de @basaltbytes/emdash-plugin-rondyr.",
    bypassed:
      "{count} soumissions de ce formulaire, du {first} au {last}, ont été envoyées directement au plugin Forms : Rondyr ne les a pas. Le plugin Forms a envoyé ses propres e-mails pour elles. Le bloc Form du plugin Forms envoie de cette façon : affichez le formulaire avec un bloc qui envoie vers /api/form.",
    unqueued:
      "{count} soumissions de ce formulaire, du {first} au {last}, n’ont pas pu entrer dans la file pour Rondyr : Rondyr ne les a pas et n’a envoyé aucun e-mail pour elles. Le plugin Forms les a gardées : téléchargez ses soumissions depuis cette date pour les lire.",
    download: "Télécharger depuis le plugin Forms",
    clearUnqueued: "Marquer comme traité",
  },
};
