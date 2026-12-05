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
      "Dit bericht is niet door een bezoeker verstuurd. Het is bedoeld om te controleren of e-mails van dit formulier deze ontvangers bereiken.",
    sent: "Verzonden",
    testId: "Test-ID",
  },
  recipientConfirmationEmail: {
    subject: "Bevestig je e-mailadres voor Rondyr",
    title: "Bevestig je e-mailadres",
    greeting: "Hallo,",
    intro:
      "Iemand heeft dit e-mailadres toegevoegd als ontvanger voor berichten van een websiteformulier dat via Rondyr loopt. Je ontvangt deze berichten pas nadat je dit hebt bevestigd.",
    open: (until) =>
      `Open deze link en klik op de knop om te bevestigen. De link werkt één keer en is geldig tot ${until} UTC:`,
    action: "E-mailadres bevestigen",
    ignore:
      "Wil je deze berichten niet ontvangen? Negeer deze e-mail: er wordt dan niets naar je verstuurd.",
    reason:
      "Je ontvangt deze e-mail omdat dit adres is toegevoegd als bestemming voor een formulier in Rondyr.",
  },
  invitationEmail: {
    subject: "Uitnodiging voor Rondyr",
    title: "Uitnodiging voor Rondyr",
    greeting: "Hallo,",
    intro:
      "Iemand heeft je uitgenodigd voor een organisatie in Rondyr, waar berichten uit websiteformulieren worden beoordeeld.",
    open: (until) =>
      `Open deze link om de organisatie te bekijken en de uitnodiging te accepteren. De link werkt één keer en is geldig tot ${until} UTC:`,
    action: "Uitnodiging bekijken",
    ignore:
      "Verwachtte je deze uitnodiging niet? Negeer deze e-mail: zonder jouw actie gebeurt er niets.",
    reason: "Je ontvangt deze e-mail omdat een beheerder dit adres heeft uitgenodigd voor Rondyr.",
  },
  otpEmail: {
    subject: "Je Rondyr-inlogcode",
    title: "Je inlogcode",
    greeting: "Hallo,",
    enterCode: "Voer deze code in op de inlogpagina van Rondyr:",
    validity:
      "Deze code is 10 minuten geldig en kan één keer worden gebruikt. Heb je deze code niet aangevraagd? Negeer deze e-mail dan.",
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
      `Test van het automatische antwoord, verzonden vanuit het Rondyr-dashboard voor “${formName}”. Geen enkele bezoeker heeft deze e-mail ontvangen.`,
  },
};
