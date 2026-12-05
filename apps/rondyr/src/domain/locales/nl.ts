import type { DomainMessages } from "./en.ts";

export const nl: DomainMessages = {
  confirmationPage: {
    title: "Bericht ontvangen",
    body: "Je bericht is opgeslagen.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Werkt de knop niet? Kopieer deze link naar je browser:",
    footer: "Rondyr, zelfgehoste formulierbackend.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(leeg)",
    subject: "Nieuw bericht",
    intro: (form) => `Nieuw bericht ontvangen via het formulier “${form}”.`,
    form: "Formulier",
    received: "Ontvangen",
    deliveryId: "Afleverings-ID",
    duplicates:
      "Rondyr kan dezelfde aflevering twee keer verzenden. Twee berichten met hetzelfde afleverings-ID zijn duplicaten.",
    testSubject: "Testbericht",
    testIntro: (form) =>
      `Testbericht verzonden vanuit het Rondyr-dashboard voor het formulier “${form}”.`,
    testNote:
      "Geen enkele bezoeker heeft dit bericht gestuurd. Het controleert of e-mails van dit formulier deze ontvangers bereiken.",
    sent: "Verzonden",
    testId: "Test-ID",
  },
  recipientConfirmationEmail: {
    subject: "Bevestig je e-mailadres voor Rondyr",
    title: "Bevestig je e-mailadres",
    greeting: "Hallo,",
    intro:
      "Iemand heeft dit adres toegevoegd als ontvanger van berichten uit een websiteformulier dat door Rondyr wordt afgehandeld. Je ontvangt deze pas nadat je hebt bevestigd.",
    open: (until) =>
      `Open deze link en druk op de knop om te bevestigen. De link werkt één keer, tot ${until} UTC:`,
    action: "E-mailadres bevestigen",
    ignore:
      "Wil je deze berichten niet ontvangen? Negeer deze e-mail: er wordt niets naar je verstuurd.",
    reason:
      "Je ontvangt deze e-mail omdat dit adres is toegevoegd aan een formulierbestemming in Rondyr.",
  },
  invitationEmail: {
    subject: "Uitnodiging voor Rondyr",
    title: "Uitnodiging voor Rondyr",
    greeting: "Hallo,",
    intro:
      "Iemand heeft je uitgenodigd om deel te nemen aan een organisatie op Rondyr, waar berichten uit websiteformulieren worden beoordeeld.",
    open: (until) =>
      `Open deze link om de organisatie te bekijken en te accepteren. De link werkt één keer, tot ${until} UTC:`,
    action: "Uitnodiging bekijken",
    ignore: "Verwachtte je deze uitnodiging niet? Negeer deze e-mail: er gebeurt niets zonder jou.",
    reason: "Je ontvangt deze e-mail omdat een beheerder dit adres heeft uitgenodigd voor Rondyr.",
  },
  otpEmail: {
    subject: "Je Rondyr-inlogcode",
    title: "Je inlogcode",
    greeting: "Hallo,",
    enterCode: "Voer deze code in op de inlogpagina van Rondyr:",
    validity:
      "Deze code blijft 10 minuten geldig en werkt één keer. Heb je deze niet aangevraagd? Negeer deze e-mail.",
    reason:
      "Je ontvangt deze e-mail omdat iemand een inlogcode heeft aangevraagd voor je Rondyr-account.",
  },
  autoReply: {
    starter: {
      subject: "We hebben je bericht ontvangen ({{form.name}})",
      body: [
        "Hallo,",
        "",
        "We hebben je bericht ontvangen dat je op {{submission.received_at}} via {{form.name}} hebt verstuurd.",
        "",
        "Referentie: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Bevestiging:",
    testPrefix: "[Test]",
    testBanner: (formName) =>
      `Automatisch testantwoord verzonden vanuit het Rondyr-dashboard voor “${formName}”. Geen enkele bezoeker heeft deze e-mail ontvangen.`,
  },
};
