import type { DomainMessages } from "./en.ts";

export const pl: DomainMessages = {
  confirmationPage: {
    title: "Wiadomość odebrana",
    body: "Twoja wiadomość została zapisana.",
  },
  emailLayout: {
    brand: "Rondyr",
    linkFallback: "Jeśli przycisk nie działa, wklej ten link w przeglądarce:",
    footer: "Rondyr, samodzielnie hostowany backend formularzy.",
  },
  submissionEmail: {
    colon: ":",
    empty: "(puste)",
    subject: "Nowa wiadomość",
    intro: (form) => `Nowa wiadomość z formularza „${form}”.`,
    form: "Formularz",
    received: "Odebrano",
    deliveryId: "ID dostarczenia",
    duplicates:
      "Rondyr może wysłać tę samą wiadomość dwukrotnie. Dwie wiadomości z tym samym ID dostarczenia to duplikaty.",
    testSubject: "Wiadomość testowa",
    testIntro: (form) => `Wiadomość testowa wysłana z panelu Rondyra dla formularza „${form}”.`,
    testNote:
      "Tej wiadomości nie wysłał żaden odwiedzający. Służy ona do sprawdzenia, czy e-maile z tego formularza docierają do tych odbiorców.",
    sent: "Wysłano",
    testId: "ID testu",
  },
  recipientConfirmationEmail: {
    subject: "Potwierdź swój adres e-mail w Rondyrze",
    title: "Potwierdź swój adres e-mail",
    greeting: "Dzień dobry,",
    intro:
      "Ktoś dodał ten adres jako odbiorcę wiadomości z formularza na stronie obsługiwanej przez Rondyr. Zaczniesz je otrzymywać dopiero po potwierdzeniu.",
    open: (until) =>
      `Aby potwierdzić, otwórz ten link i kliknij przycisk. Link działa jednorazowo, do ${until} UTC:`,
    action: "Potwierdź adres e-mail",
    ignore:
      "Jeśli nie chcesz otrzymywać tych wiadomości, zignoruj ten e-mail: nic nie zostanie do Ciebie wysłane.",
    reason:
      "Otrzymujesz ten e-mail, ponieważ ten adres został dodany jako miejsce docelowe formularza w Rondyrze.",
  },
  invitationEmail: {
    subject: "Zaproszenie do Rondyra",
    title: "Zaproszenie do Rondyra",
    greeting: "Dzień dobry,",
    intro:
      "Zaproszono Cię do organizacji w Rondyrze, gdzie przeglądane są wiadomości z formularzy na jej stronie.",
    open: (until) =>
      `Otwórz ten link, aby zobaczyć organizację i zaakceptować zaproszenie. Link działa jednorazowo, do ${until} UTC:`,
    action: "Zobacz zaproszenie",
    ignore:
      "Jeśli nie spodziewasz się tego zaproszenia, zignoruj ten e-mail: bez Twojego działania nic się nie stanie.",
    reason: "Otrzymujesz ten e-mail, ponieważ administrator zaprosił ten adres do Rondyra.",
  },
  otpEmail: {
    subject: "Twój kod logowania do Rondyra",
    title: "Twój kod logowania",
    greeting: "Dzień dobry,",
    enterCode: "Wpisz ten kod na stronie logowania Rondyra:",
    validity:
      "Ten kod jest ważny przez 10 minut i działa jednorazowo. Jeśli prośba o kod nie pochodzi od Ciebie, zignoruj ten e-mail.",
    reason:
      "Otrzymujesz ten e-mail, ponieważ poproszono o kod logowania dla Twojego konta w Rondyrze.",
  },
  autoReply: {
    starter: {
      subject: "Otrzymaliśmy Twoją wiadomość ({{form.name}})",
      body: [
        "Dzień dobry,",
        "",
        "Otrzymaliśmy Twoją wiadomość wysłaną przez formularz {{form.name}} ({{submission.received_at}}).",
        "",
        "Numer referencyjny: {{submission.id}}",
      ].join("\n"),
    },
    subjectPrefix: "Potwierdzenie:",
    testPrefix: "[Test]",
    testBanner: (formName) =>
      `Testowa automatyczna odpowiedź wysłana z panelu Rondyra dla formularza „${formName}”. Żaden odwiedzający nie otrzymał tego e-maila.`,
  },
};
