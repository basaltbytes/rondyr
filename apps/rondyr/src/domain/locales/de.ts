import type { DomainMessages } from "./en.ts";

export const de: DomainMessages = {
  confirmationPage: {
    title: "Nachricht erhalten",
    body: "Ihre Nachricht wurde gespeichert.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Falls der Button nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:",
    footer: "Rondyr, selbst gehostetes Formular-Backend.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(leer)",
    subject: "Neue Nachricht",
    intro: (form) => `Neue Nachricht über das Formular „${form}“ eingegangen.`,
    form: "Formular",
    received: "Eingegangen",
    deliveryId: "Zustellungs-ID",
    duplicates:
      "Rondyr kann dieselbe Zustellung zweimal senden. Zwei Nachrichten mit derselben Zustellungs-ID sind Duplikate.",
    testSubject: "Testnachricht",
    testIntro: (form) => `Testnachricht aus dem Rondyr-Dashboard für das Formular „${form}“.`,
    testNote:
      "Diese Nachricht stammt nicht von einem Besucher. Sie prüft, ob die E-Mails dieses Formulars diese Empfänger erreichen.",
    sent: "Gesendet",
    testId: "Test-ID",
  },
  recipientConfirmationEmail: {
    subject: "Bestätigen Sie Ihre E-Mail-Adresse für Rondyr",
    title: "E-Mail-Adresse bestätigen",
    greeting: "Hallo,",
    intro:
      "Jemand hat diese Adresse als Empfänger für Nachrichten eines Website-Formulars hinzugefügt, das über Rondyr läuft. Sie erhalten diese Nachrichten erst nach Ihrer Bestätigung.",
    open: (until) =>
      `Öffnen Sie zum Bestätigen diesen Link und klicken Sie auf den Button. Der Link ist einmalig gültig bis ${until} UTC:`,
    action: "E-Mail-Adresse bestätigen",
    ignore:
      "Wenn Sie diese Nachrichten nicht erhalten möchten, ignorieren Sie diese E-Mail einfach: Es wird nichts an Sie gesendet.",
    reason:
      "Sie erhalten diese E-Mail, weil diese Adresse als Ziel eines Rondyr-Formulars hinzugefügt wurde.",
  },
  invitationEmail: {
    subject: "Einladung zu Rondyr",
    title: "Einladung zu Rondyr",
    greeting: "Hallo,",
    intro:
      "Sie wurden in eine Organisation auf Rondyr eingeladen, in der die Nachrichten der Website-Formulare geprüft werden.",
    open: (until) =>
      `Öffnen Sie diesen Link, um die Organisation anzusehen und die Einladung anzunehmen. Der Link ist einmalig gültig bis ${until} UTC:`,
    action: "Einladung ansehen",
    ignore:
      "Wenn Sie diese Einladung nicht erwartet haben, ignorieren Sie diese E-Mail einfach: Ohne Ihre Zustimmung passiert nichts.",
    reason:
      "Sie erhalten diese E-Mail, weil ein Administrator diese Adresse zu Rondyr eingeladen hat.",
  },
  otpEmail: {
    subject: "Ihr Rondyr-Anmeldecode",
    title: "Ihr Anmeldecode",
    greeting: "Hallo,",
    enterCode: "Geben Sie diesen Code auf der Rondyr-Anmeldeseite ein:",
    validity:
      "Dieser Code ist 10 Minuten gültig und einmalig verwendbar. Wenn Sie ihn nicht angefordert haben, ignorieren Sie diese E-Mail einfach.",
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
      `Test der automatischen Antwort aus dem Rondyr-Dashboard für „${formName}“. Kein Besucher hat diese E-Mail erhalten.`,
  },
};
