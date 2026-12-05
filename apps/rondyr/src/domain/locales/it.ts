import type { DomainMessages } from "./en.ts";

export const it: DomainMessages = {
  confirmationPage: {
    title: "Messaggio ricevuto",
    body: "Il tuo messaggio è stato registrato.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Se il pulsante non funziona, copia questo link nel tuo browser:",
    footer: "Rondyr, backend per moduli self-hosted.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(vuoto)",
    subject: "Nuovo messaggio",
    intro: (form) => `Nuovo messaggio ricevuto tramite il modulo “${form}”.`,
    form: "Modulo",
    received: "Ricevuto il",
    deliveryId: "ID consegna",
    duplicates:
      "Rondyr può inviare la stessa consegna due volte. Due messaggi con lo stesso ID consegna sono duplicati.",
    testSubject: "Messaggio di prova",
    testIntro: (form) =>
      `Messaggio di prova inviato dalla dashboard di Rondyr per il modulo “${form}”.`,
    testNote:
      "Nessun visitatore ha inviato questo messaggio. Serve a verificare che le email di questo modulo raggiungano questi destinatari.",
    sent: "Inviato il",
    testId: "ID test",
  },
  recipientConfirmationEmail: {
    subject: "Conferma il tuo indirizzo email per Rondyr",
    title: "Conferma il tuo indirizzo email",
    greeting: "Ciao,",
    intro:
      "Qualcuno ha aggiunto questo indirizzo come destinatario dei messaggi di un modulo web gestito da Rondyr. Li riceverai solo dopo la conferma.",
    open: (until) =>
      `Per confermare, apri questo link e premi il pulsante. Funziona una sola volta, fino al ${until} UTC:`,
    action: "Conferma indirizzo email",
    ignore: "Se non desideri questi messaggi, ignora questa email: non ti verrà inviato nulla.",
    reason:
      "Ricevi questa email perché questo indirizzo è stato aggiunto a una destinazione di un modulo Rondyr.",
  },
  invitationEmail: {
    subject: "Invito a Rondyr",
    title: "Invito a Rondyr",
    greeting: "Ciao,",
    intro:
      "Qualcuno ti ha invitato a unirti a un’organizzazione su Rondyr, dove vengono esaminati i messaggi dei moduli del sito.",
    open: (until) =>
      `Apri questo link per vedere l’organizzazione e accettare. Funziona una sola volta, fino al ${until} UTC:`,
    action: "Visualizza invito",
    ignore:
      "Se non ti aspettavi questo invito, ignora questa email: non succede nulla senza il tuo intervento.",
    reason: "Ricevi questa email perché un amministratore ha invitato questo indirizzo su Rondyr.",
  },
  otpEmail: {
    subject: "Il tuo codice di accesso Rondyr",
    title: "Il tuo codice di accesso",
    greeting: "Ciao,",
    enterCode: "Inserisci questo codice nella pagina di accesso di Rondyr:",
    validity:
      "Questo codice resta valido per 10 minuti e funziona una sola volta. Se non lo hai richiesto, ignora questa email.",
    reason:
      "Ricevi questa email perché è stato richiesto un codice di accesso per il tuo account Rondyr.",
  },
  autoReply: {
    starter: {
      subject: "Abbiamo ricevuto il tuo messaggio ({{form.name}})",
      body: [
        "Ciao,",
        "",
        "Abbiamo ricevuto il tuo messaggio inviato tramite {{form.name}} il {{submission.received_at}}.",
        "",
        "Riferimento: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Conferma:",
    testPrefix: "[Test]",
    testBanner: (formName) =>
      `Risposta automatica di prova inviata dalla dashboard di Rondyr per “${formName}”. Nessun visitatore ha ricevuto questa email.`,
  },
};
