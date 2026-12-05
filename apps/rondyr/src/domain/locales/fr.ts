import type { DomainMessages } from "./en.ts";

export const fr: DomainMessages = {
  confirmationPage: {
    title: "Message reçu",
    body: "Votre message a été enregistré.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :",
    footer: "Rondyr, gestionnaire de formulaires auto-hébergé.",
  },
  submissionEmail: {
    colon: " :",
    empty: "(vide)",
    subject: "Nouveau message",
    intro: (form) => `Nouveau message reçu par le formulaire « ${form} ».`,
    form: "Formulaire",
    received: "Reçu le",
    deliveryId: "Identifiant de livraison",
    duplicates:
      "Rondyr peut envoyer deux fois la même livraison. Deux messages qui portent le même identifiant de livraison sont des doublons.",
    testSubject: "Message d’essai",
    testIntro: (form) =>
      `Message d’essai envoyé depuis le dashboard Rondyr pour le formulaire « ${form} ».`,
    testNote:
      "Aucun visiteur n’a envoyé ce message. Il vérifie que les e-mails de ce formulaire arrivent à ces destinataires.",
    sent: "Envoyé le",
    testId: "Identifiant d’essai",
  },
  recipientConfirmationEmail: {
    subject: "Confirmez votre adresse e-mail pour Rondyr",
    title: "Confirmez votre adresse e-mail",
    greeting: "Bonjour,",
    intro:
      "Quelqu’un a ajouté cette adresse aux destinataires des messages d’un formulaire de site web géré par Rondyr. Vous ne les recevrez qu’après avoir confirmé.",
    open: (until) =>
      `Pour confirmer, ouvrez ce lien et appuyez sur le bouton. Il sert une fois, jusqu’au ${until} UTC :`,
    action: "Confirmer l’adresse e-mail",
    ignore: "Si vous ne voulez pas de ces messages, ignorez cet e-mail : rien ne vous sera envoyé.",
    reason:
      "Vous recevez cet e-mail parce que cette adresse a été ajoutée à un destinataire de formulaire Rondyr.",
  },
  invitationEmail: {
    subject: "Invitation à Rondyr",
    title: "Invitation à Rondyr",
    greeting: "Bonjour,",
    intro:
      "Quelqu’un vous invite à rejoindre une organisation sur Rondyr, où sont relus les messages des formulaires de son site.",
    open: (until) =>
      `Ouvrez ce lien pour voir l’organisation et accepter. Il sert une fois, jusqu’au ${until} UTC :`,
    action: "Voir l’invitation",
    ignore:
      "Si vous n’attendiez pas cette invitation, ignorez cet e-mail : rien ne se passe sans vous.",
    reason: "Vous recevez cet e-mail parce qu’un administrateur a invité cette adresse sur Rondyr.",
  },
  otpEmail: {
    subject: "Votre code de connexion Rondyr",
    title: "Votre code de connexion",
    greeting: "Bonjour,",
    enterCode: "Saisissez ce code sur la page de connexion Rondyr :",
    validity:
      "Ce code reste valable 10 minutes et ne sert qu’une fois. Si vous n’avez rien demandé, ignorez cet e-mail.",
    reason:
      "Vous recevez cet e-mail parce qu’un code de connexion a été demandé pour votre compte Rondyr.",
  },
  autoReply: {
    starter: {
      subject: "Nous avons bien reçu votre message ({{form.name}})",
      body: [
        "Bonjour,",
        "",
        "Nous avons bien reçu votre message envoyé via {{form.name}} le {{submission.received_at}}.",
        "",
        "Référence : {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Confirmation :",
    testPrefix: "[Essai]",
    testBanner: (formName) =>
      `Réponse automatique d’essai envoyée depuis le dashboard Rondyr pour « ${formName} ». Aucun visiteur n’a reçu cet e-mail.`,
  },
};
