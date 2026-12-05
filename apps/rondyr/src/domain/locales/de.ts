import type { DomainMessages } from "./en.ts";

export const de: DomainMessages = {
  confirmationPage: {
    title: "Nachricht erhalten",
    body: "Ihre Nachricht wurde gespeichert.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback:
      "Falls die Schaltfläche nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:",
    footer: "Rondyr, selbst gehostetes Formular-Backend.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(leer)",
    subject: "Neue Nachricht",
    intro: (form) => `Neue Nachricht über das Formular „${form}“ erhalten.`,
    form: "Formular",
    received: "Eingegangen",
    deliveryId: "Zustellungs-ID",
    duplicates:
      "Rondyr kann dieselbe Zustellung zweimal senden. Zwei Nachrichten mit derselben Zustellungs-ID sind Duplikate.",
    testSubject: "Testnachricht",
    testIntro: (form) =>
      `Testnachricht aus dem Rondyr-Dashboard für das Formular „${form}“ gesendet.`,
    testNote:
      "Diese Nachricht stammt von keinem Besucher. Sie prüft, ob die E-Mails dieses Formulars diese Empfänger erreichen.",
    sent: "Gesendet",
    testId: "Test-ID",
  },
  recipientConfirmationEmail: {
    subject: "Bestätigen Sie Ihre E-Mail-Adresse für Rondyr",
    title: "Bestätigen Sie Ihre E-Mail-Adresse",
    greeting: "Hallo,",
    intro:
      "Jemand hat diese Adresse als Empfänger für Nachrichten eines Website-Formulars hinzugefügt, das über Rondyr läuft. Sie erhalten diese erst nach Ihrer Bestätigung.",
    open: (until) =>
      `Öffnen Sie zum Bestätigen diesen Link und klicken Sie auf die Schaltfläche. Er ist einmalig gültig bis ${until} UTC:`,
    action: "E-Mail-Adresse bestätigen",
    ignore:
      "Wenn Sie diese Nachrichten nicht erhalten möchten, ignorieren Sie diese E-Mail: Es wird nichts an Sie gesendet.",
    reason:
      "Sie erhalten diese E-Mail, weil diese Adresse als Ziel eines Rondyr-Formulars hinzugefügt wurde.",
  },
  invitationEmail: {
    subject: "Einladung zu Rondyr",
    title: "Einladung zu Rondyr",
    greeting: "Hallo,",
    intro:
      "Jemand hat Sie in eine Organisation auf Rondyr eingeladen, in der die Nachrichten der Website-Formulare geprüft werden.",
    open: (until) =>
      `Öffnen Sie diesen Link, um die Organisation anzusehen und anzunehmen. Er ist einmalig gültig bis ${until} UTC:`,
    action: "Einladung ansehen",
    ignore:
      "Wenn Sie diese Einladung nicht erwartet haben, ignorieren Sie diese E-Mail: Ohne Ihre Zustimmung passiert nichts.",
    reason:
      "Sie erhalten diese E-Mail, weil ein Administrator diese Adresse zu Rondyr eingeladen hat.",
  },
  otpEmail: {
    subject: "Ihr Rondyr-Anmeldecode",
    title: "Ihr Anmeldecode",
    greeting: "Hallo,",
    enterCode: "Geben Sie diesen Code auf der Rondyr-Anmeldeseite ein:",
    validity:
      "Dieser Code ist 10 Minuten lang gültig und einmalig verwendbar. Wenn Sie ihn nicht angefordert haben, ignorieren Sie diese E-Mail.",
    reason:
      "Sie erhalten diese E-Mail, weil für Ihr Rondyr-Konto ein Anmeldecode angefordert wurde.",
  },
  autoReply: {
    starter: {
      subject: "Wir haben Ihre Nachricht erhalten ({{form.name}})",
      body: [
        "Hallo,",
        "",
        "wir haben Ihre Nachricht über {{form.name}} am {{submission.received_at}} erhalten.",
        "",
        "Referenz: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Bestätigung:",
    testPrefix: "[Test]",
    testBanner: (formName) =>
      `Test der automatischen Antwort, gesendet aus dem Rondyr-Dashboard für „${formName}“. Kein Besucher hat diese E-Mail erhalten.`,
  },
};
